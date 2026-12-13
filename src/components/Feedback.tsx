import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Review = { id: string; name: string; email: string; rating: number; body: string; likes: number; dislikes: number; created_at: string };
type Vote = 'like' | 'dislike';

const ratingLabels = ['1 star', '2 stars', '3 stars', '4 stars', '5 stars'];
const voterKey = 'taxua.feedback.voter';
const votesKey = 'taxua.feedback.votes';

export function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '';
  return `${local.slice(0, 3)}***@${domain}`;
}

// A random per-browser id keeps one vote per review without collecting personal data.
export function voterId() {
  let id = localStorage.getItem(voterKey);
  if (!id) { id = crypto.randomUUID().replace(/-/g, ''); localStorage.setItem(voterKey, id); }
  return id;
}

export function readVotes(): Record<string, Vote> {
  try { return JSON.parse(localStorage.getItem(votesKey) ?? '{}') as Record<string, Vote>; } catch { return {}; }
}

export function writeVote(reviewId: string, vote: Vote | '') {
  const votes = readVotes();
  if (vote) votes[reviewId] = vote; else delete votes[reviewId];
  localStorage.setItem(votesKey, JSON.stringify(votes));
}

export default function Feedback() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [body, setBody] = useState('');
  const [sent, setSent] = useState(false);
  const [page, setPage] = useState(0);
  const perPage = 3;
  const [myVotes, setMyVotes] = useState<Record<string, Vote>>(readVotes);
  const form = useRef<HTMLFormElement>(null);

  const reviews = useQuery({
    queryKey: ['feedback'],
    enabled: !!supabase,
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('list_feedback', { p_limit: 30 });
      if (error) throw error;
      return (data ?? []) as Review[];
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error('Not configured');
      const { error } = await supabase.rpc('submit_feedback', {
        p_name: name.trim(), p_email: email.trim(), p_rating: rating, p_body: body.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setSent(true); setName(''); setEmail(''); setRating(0); setBody('');
      void queryClient.invalidateQueries({ queryKey: ['feedback'] });
    },
  });

  const vote = useMutation({
    mutationFn: async ({ id, choice }: { id: string; choice: Vote }) => {
      if (!supabase) throw new Error('Not configured');
      const current = myVotes[id];
      const next: Vote | '' = current === choice ? '' : choice;
      const { error } = await supabase.rpc('vote_feedback', { p_feedback_id: id, p_voter: voterId(), p_vote: next });
      if (error) throw error;
      return { id, next };
    },
    onSuccess: ({ id, next }) => {
      writeVote(id, next);
      setMyVotes(readVotes());
      void queryClient.invalidateQueries({ queryKey: ['feedback'] });
    },
  });

  const average = reviews.data?.length
    ? reviews.data.reduce((sum, r) => sum + r.rating, 0) / reviews.data.length
    : 0;
  const total = reviews.data?.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, pageCount - 1);
  const paged = (reviews.data ?? []).slice(current * perPage, current * perPage + perPage);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!rating || name.trim().length < 2 || body.trim().length < 5) return;
    setSent(false);
    submit.mutate();
  }

  return <section className="section feedback" id="feedback">
    <div className="feedback-intro">
      <p className="overline">TRAVELLER FEEDBACK</p>
      <h2 style={{ whiteSpace: 'pre-line' }}>{'What the journey\nleft behind.'}</h2>
      <p>Share your experience in your own words. Your email is only used to keep the reviews genuine and is never shown in full.</p>
      {!!reviews.data?.length && <div className="feedback-average">
        <Stars value={Math.round(average)}/>
        <strong>{average.toFixed(1)} / 5</strong>
        <span>{reviews.data.length} reviews</span>
      </div>}
    </div>
    <div className="feedback-body">
      <form ref={form} className="feedback-form" onSubmit={onSubmit} noValidate>
        <h3>Write your experience</h3>
        <label>Name<input value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" placeholder="Your name"/></label>
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200} autoComplete="email" placeholder="you@example.com"/></label>
        <fieldset className="feedback-rating">
          <legend>Your rating</legend>
          <div role="radiogroup" aria-label="Rating from 1 to 5 stars">
            {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={ratingLabels[value - 1]} className={(hovered || rating) >= value ? 'filled' : ''} onMouseEnter={() => setHovered(value)} onMouseLeave={() => setHovered(0)} onFocus={() => setHovered(value)} onBlur={() => setHovered(0)} onClick={() => setRating(value)}><Star size={26} aria-hidden="true"/></button>)}
          </div>
          <small>{rating ? ratingLabels[rating - 1] : 'Tap a star'}</small>
        </fieldset>
        <label>Your experience<textarea value={body} onChange={e => setBody(e.target.value)} required minLength={5} maxLength={1200} rows={5} placeholder="What did you do, see or learn?"/></label>
        <small>Your name, rating and review will be public. Your email stays private.</small>
        {submit.isError && <p role="alert" className="error">Could not send your review. Please check the details and try again.</p>}
        {sent && <p role="status" className="notice">Thank you. Your review has been posted.</p>}
        <button className="btn" type="submit" disabled={submit.isPending || !rating}>{submit.isPending ? 'Sending…' : 'Post review'}</button>
      </form>
      <div className="feedback-list" aria-live="polite">
        {!supabase && <p>Reviews are not connected yet.</p>}
        {reviews.isPending && supabase && <p>Loading reviews…</p>}
        {reviews.isError && <p role="alert">Could not load reviews. Please try again later.</p>}
        {reviews.data?.length === 0 && <p>No reviews yet. Be the first to share.</p>}
        {paged.map(review => <article key={review.id}>
          <header><strong>{review.name}</strong><span>{maskEmail(review.email)}</span></header>
          <Stars value={review.rating}/>
          <p>{review.body}</p>
          <small>{new Date(review.created_at).toLocaleDateString('en-GB')}</small>
          <div className="feedback-votes">
            <button type="button" className={myVotes[review.id] === 'like' ? 'active' : ''} aria-pressed={myVotes[review.id] === 'like'} aria-label="Helpful" disabled={vote.isPending || !supabase} onClick={() => vote.mutate({ id: review.id, choice: 'like' })}><ThumbsUp size={15} aria-hidden="true"/>{review.likes}</button>
            <button type="button" className={myVotes[review.id] === 'dislike' ? 'active' : ''} aria-pressed={myVotes[review.id] === 'dislike'} aria-label="Not helpful" disabled={vote.isPending || !supabase} onClick={() => vote.mutate({ id: review.id, choice: 'dislike' })}><ThumbsDown size={15} aria-hidden="true"/>{review.dislikes}</button>
          </div>
        </article>)}
        {pageCount > 1 && <nav className="feedback-pager" aria-label="Feedback pages">
          <button type="button" onClick={() => setPage(current - 1)} disabled={current === 0}>Previous</button>
          <span>Page {current + 1} of {pageCount}</span>
          <button type="button" onClick={() => setPage(current + 1)} disabled={current >= pageCount - 1}>Next</button>
        </nav>}
      </div>
    </div>
  </section>;
}

function Stars({ value }: { value: number }) {
  return <span className="stars" aria-label={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={16} className={n <= value ? 'filled' : ''} aria-hidden="true"/>)}</span>;
}
