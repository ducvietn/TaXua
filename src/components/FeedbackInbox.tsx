import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Review = { id: string; name: string; email: string; rating: number; body: string; is_published: boolean; likes: number; dislikes: number; created_at: string };

export default function FeedbackInbox() {
  const queryClient = useQueryClient();
  const reviews = useQuery({
    queryKey: ['feedback-admin'],
    enabled: !!supabase,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase!.from('feedback')
        .select('id,name,email,rating,body,is_published,likes,dislikes,created_at')
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data as Review[];
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { is_published?: boolean } | null }) => {
      const query = patch
        ? supabase!.from('feedback').update(patch).eq('id', id)
        : supabase!.from('feedback').delete().eq('id', id);
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['feedback-admin'] }); void queryClient.invalidateQueries({ queryKey: ['feedback'] }); },
  });

  return <section className="demo-admin">
    <h2>Đánh giá của du khách</h2>
    <p>Đánh giá đã đăng hiển thị công khai với email được che bớt. Có thể ẩn hoặc xoá từng đánh giá tại đây.</p>
    {reviews.isError && <p role="alert">Chưa tải được đánh giá. Kiểm tra đã chạy schema.sql mới và quyền quản trị.</p>}
    {reviews.isLoading && <p>Đang tải…</p>}
    {reviews.data?.length === 0 && <p>Chưa có đánh giá nào.</p>}
    {update.isError && <p role="alert" className="error">Cập nhật thất bại. Vui lòng thử lại.</p>}
    <div className="feedback-admin-list">
      {reviews.data?.map(review => <article key={review.id}>
        <header><strong>{review.name}</strong><span>{review.email}</span><span className="pill">{review.is_published ? 'Đang hiển thị' : 'Đã ẩn'}</span></header>
        <span className="stars" aria-label={`${review.rating} trên 5 sao`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={16} className={n <= review.rating ? 'filled' : ''} aria-hidden="true"/>)}</span>
        <small>{review.likes} lượt thích · {review.dislikes} không thích</small>
        <p>{review.body}</p>
        <small>{new Date(review.created_at).toLocaleString('vi-VN')}</small>
        <div className="checkout-actions">
          <button className="btn ghost" disabled={update.isPending} onClick={() => update.mutate({ id: review.id, patch: { is_published: !review.is_published } })}>{review.is_published ? 'Ẩn đánh giá' : 'Hiện lại'}</button>
          <button className="btn ghost" disabled={update.isPending} onClick={() => { if (window.confirm('Xoá vĩnh viễn đánh giá này?')) update.mutate({ id: review.id, patch: null }); }}>Xoá</button>
        </div>
      </article>)}
    </div>
  </section>;
}
