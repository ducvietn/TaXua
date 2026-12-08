import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2, LoaderCircle } from 'lucide-react';
import { submitBooking } from '../lib/api';
import { hasSupabase } from '../lib/supabase';
import type { Tour } from '../types';

const copy = {
 vi: {
  nameError: 'Nhập họ tên từ 2 đến 120 ký tự.', emailError: 'Nhập địa chỉ email hợp lệ (tối đa 200 ký tự).', consentError: 'Vui lòng đồng ý để chúng tôi liên hệ.',
  heading: 'Kể chúng tôi về chuyến đi', privacy: 'Thông tin chỉ dùng để tư vấn yêu cầu này.', name: 'Họ và tên', email: 'Email', period: 'Thời gian mong muốn',
  periods: ['Chưa quyết định', 'Tháng 3 – 5', 'Tháng 6 – 8', 'Tháng 9 – 11', 'Tháng 12 – 2', 'Nhóm riêng / lịch linh hoạt'],
  consent: 'Tôi đồng ý để đơn vị tổ chức dùng tên và email để liên hệ về chuyến đi.', preview: 'Bản xem thử: chưa kết nối hệ thống nhận đăng ký.',
  loadError: 'Không tải được tour.', retry: 'Thử lại', empty: 'Chưa có tour được mở nhận yêu cầu.', failure: 'Gửi chưa thành công. Thông tin bạn nhập vẫn được giữ; vui lòng thử lại.',
  sending: 'Đang gửi…', send: 'Gửi yêu cầu tư vấn', note: 'Không thu tiền hoặc giữ chỗ tự động khi gửi form.',
  success: 'Đã nhận lời hẹn của bạn.', reference: 'Mã yêu cầu', clarification: 'Đây là yêu cầu tư vấn, chưa phải xác nhận chỗ hoặc thanh toán.', another: 'Gửi yêu cầu khác',
 },
 en: {
  nameError: 'Enter a name between 2 and 120 characters.', emailError: 'Enter a valid email address (up to 200 characters).', consentError: 'Please agree so we can contact you.',
  heading: 'Tell us about your trip', privacy: 'Your details are used only to discuss this request.', name: 'Full name', email: 'Email', period: 'Preferred travel period',
  periods: ['Not decided yet', 'March – May', 'June – August', 'September – November', 'December – February', 'Private group / flexible dates'],
  consent: 'I agree that the organiser may use my name and email to contact me about this trip.', preview: 'Preview: the enquiry service is not connected yet.',
  loadError: 'We could not load the tour.', retry: 'Try again', empty: 'No tours are currently accepting enquiries.', failure: 'Your request could not be sent. Your details have been kept; please try again.',
  sending: 'Sending…', send: 'Send a trip enquiry', note: 'Sending this form does not take payment or reserve a place.',
  success: 'Your enquiry has been received.', reference: 'Enquiry reference', clarification: 'This is a consultation request, not a booking confirmation or payment.', another: 'Send another enquiry',
 },
};
const periodValues = ['undecided', 'march-may', 'june-august', 'september-november', 'december-february', 'private-flexible'] as const;

export default function BookingForm({ tour, loading, error, retry, language = 'vi' }: {
 tour?: Tour; loading: boolean; error: boolean; retry: () => void; language?: 'vi' | 'en';
}) {
 const t = copy[language];
 const schema = z.object({
  name: z.string().trim().min(2, t.nameError).max(120, t.nameError),
  email: z.string().trim().pipe(z.email(t.emailError).max(200, t.emailError)),
  date: z.enum(periodValues),
  consent: z.boolean().refine(Boolean, t.consentError),
 });
 type Values = z.infer<typeof schema>;
 const [reference, setReference] = useState('');
 const successRef = useRef<HTMLHeadingElement>(null);
 const submissionLock = useRef(false);
 const { register, handleSubmit, formState: { errors }, reset, clearErrors } = useForm<Values>({
  resolver: zodResolver(schema), defaultValues: { name: '', email: '', date: 'undecided', consent: false },
 });
 useEffect(() => { clearErrors(); }, [language, clearErrors]);
 useEffect(() => { if (reference) successRef.current?.focus(); }, [reference]);
 const mutation = useMutation({
  mutationFn: (values: Values) => {
   if (!tour) throw new Error('Tour unavailable');
   // Store a consistent period regardless of the interface language.
   return submitBooking({ ...values, date: copy.vi.periods[periodValues.indexOf(values.date)] }, tour.id);
  },
  onSuccess: (id) => { setReference(id); reset(); },
  onSettled: () => { submissionLock.current = false; },
 });
 if (reference) return <div className="booking-card success" role="status">
  <CheckCircle2 size={44} aria-hidden="true" /><h3 ref={successRef} tabIndex={-1}>{t.success}</h3>
  <p>{t.reference}: <strong>{reference}</strong></p><p>{t.clarification}</p>
  <button className="btn" onClick={() => { setReference(''); mutation.reset(); }}>{t.another}</button>
 </div>;
 return <form className="booking-card" noValidate aria-busy={mutation.isPending} onSubmit={handleSubmit(values => {
  if (submissionLock.current || !tour || loading) return;
  submissionLock.current = true;
  mutation.mutate(values);
 })}>
  <h3>{t.heading}</h3><p>{t.privacy}</p>
  <label htmlFor="booking-name">{t.name}<input id="booking-name" autoComplete="name" maxLength={120} placeholder={language === 'vi' ? 'Nguyễn Minh Anh' : 'Your full name'} {...register('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
   {errors.name && <span id="name-error" className="error">{errors.name.message}</span>}</label>
  <label htmlFor="booking-email">{t.email}<input id="booking-email" autoComplete="email" type="email" maxLength={200} placeholder="you@example.com" {...register('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} />
   {errors.email && <span id="email-error" className="error">{errors.email.message}</span>}</label>
  <label htmlFor="booking-period">{t.period}<select id="booking-period" {...register('date')}>{periodValues.map((value, i) => <option key={value} value={value}>{t.periods[i]}</option>)}</select></label>
  <label className="consent" htmlFor="booking-consent"><input id="booking-consent" type="checkbox" {...register('consent')} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-error' : undefined} /><span>{t.consent}</span></label>
  {errors.consent && <span id="consent-error" className="error">{errors.consent.message}</span>}
  {!hasSupabase && <p className="notice">{t.preview}</p>}
  {hasSupabase && error && <p className="error" role="alert">{t.loadError} <button type="button" className="text-button" onClick={retry}>{t.retry}</button></p>}
  {hasSupabase && !loading && !error && !tour && <p className="notice">{t.empty}</p>}
  {mutation.isError && <p className="error" role="alert">{t.failure}</p>}
  <button className="btn" disabled={!tour || mutation.isPending || loading} type="submit">{mutation.isPending ? <><LoaderCircle className="spin" size={18} aria-hidden="true" />{t.sending}</> : <>{t.send}<ArrowUpRight size={18} aria-hidden="true" /></>}</button>
  <small>{t.note}</small>
 </form>;
}
