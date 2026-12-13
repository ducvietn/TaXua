import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';

type Message = { id: number; body: string; sender: string; created_at: string };
type Thread = { id: string; name: string; email: string; created_at: string };
export default function Consultation({ language }: { language: 'vi'|'en' }) {
 const {pathname}=useLocation(); const en=language==='en'; const t=(vi:string,eng:string)=>en?eng:vi;
 const [open,setOpen]=useState(false); const [token,setToken]=useState(()=>{try{return localStorage.getItem('hd-consultation')||'';}catch{return '';}});
 const [name,setName]=useState('');const [email,setEmail]=useState('');const [body,setBody]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const end=useRef<HTMLDivElement>(null); const dialog=useRef<HTMLDialogElement>(null);
 const queryClient=useQueryClient();
 // A conversation deleted on the server must not trap this browser in a dead thread.
 const forget=()=>{try{localStorage.removeItem('hd-consultation');}catch{/* Nothing to clear. */}setToken('');};
 const isGone=(error:{message?:string}|null)=>!!error&&/unavailable|invalid request/i.test(error.message??'');
 const messages=useQuery({queryKey:['consultation',token],enabled:open&&!!token&&!!supabase,refetchInterval:4000,queryFn:async()=>{const {data,error}=await supabase!.rpc('consultation_visit',{p_token:token,p_action:'read'});if(isGone(error))forget();if(error)throw error;return data as Message[];},retry:(count,error)=>!isGone(error as {message?:string})&&count<2});
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'});},[messages.data]);
 useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close();},[open]);
 async function send(event:React.FormEvent){
  event.preventDefault();if(busy||!supabase)return;setBusy(true);setError('');
  try{
   const secret=token||crypto.randomUUID()+crypto.randomUUID();
   let action=token?'send':'start';
   let result=await supabase.rpc('consultation_visit',{p_token:secret,p_action:action,p_body:body.trim(),p_name:name.trim(),p_email:email.trim()});
   // The stored thread no longer exists: drop it and open a fresh one with the details just typed.
   if(isGone(result.error)&&action==='send'){
    forget();
    if(name.trim().length<2||!/@/.test(email)){setError(t('Hội thoại cũ đã bị xoá. Vui lòng nhập lại họ tên và email để bắt đầu hội thoại mới.','The previous conversation was removed. Enter your name and email to start a new one.'));return;}
    action='start';
    result=await supabase.rpc('consultation_visit',{p_token:secret,p_action:action,p_body:body.trim(),p_name:name.trim(),p_email:email.trim()});
   }
   if(result.error)throw result.error;
   setToken(secret);
   try{localStorage.setItem('hd-consultation',secret);}catch{/* Conversation remains available in memory. */}
   setBody('');
   // Seed the thread from the RPC reply so the chat view appears immediately.
   queryClient.setQueryData(['consultation',secret],result.data as Message[]);
   await queryClient.invalidateQueries({queryKey:['consultation',secret]});
  }catch{setError(t('Chưa gửi được tin nhắn. Nội dung vẫn được giữ, vui lòng thử lại.','Could not send. Your message has been kept; please try again.'));}
  finally{setBusy(false);}
 }
 if(pathname==='/admin')return null;
 return <><button className="quick-contact" onClick={()=>setOpen(true)}><MessageCircle size={20}/>{t('Tư vấn trực tuyến','Chat with us')}</button><dialog ref={dialog} className="consultation-dialog" onCancel={()=>setOpen(false)} onClose={()=>setOpen(false)}><div className="consultation-heading"><h2>{t('Trao đổi về chuyến đi','Talk about your journey')}</h2><button className="text-button" aria-label={t('Đóng','Close')} onClick={()=>setOpen(false)}><X/></button></div><p>{t('Nhắn cho nhóm tổ chức. Bạn có thể quay lại trên trình duyệt này để xem trả lời. Đây là tư vấn với nhân viên, phản hồi khi có người trực.','Message the organising team. Return in this browser to read replies. A team member will reply when available.')}</p>{!supabase?<p role="status">{t('Kênh tư vấn chưa kết nối. Vui lòng thử lại sau.','Chat is not connected yet. Please try again later.')}</p>:<><div className="consultation-messages" aria-live="polite" aria-label={t('Tin nhắn','Messages')}>{messages.isError&&<p role="alert">{t('Không tải được hội thoại, đang thử kết nối lại.','Unable to load this conversation. Reconnecting.')}</p>}{messages.data?.map(m=><article className={`consultation-message ${m.sender==='admin'?'from-team':'from-visitor'}`} key={m.id}><strong>{m.sender==='admin'?t('Nhóm tổ chức','Organising team'):t('Bạn','You')}</strong><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString(en?'en-GB':'vi-VN')}</small></article>)}<div ref={end}/></div><form className="checkout-form" onSubmit={send}>{!token&&<><label>{t('Họ tên','Name')}<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label><label>Email<input type="email" required maxLength={200} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><small>{t('Tên, email và tin nhắn được lưu để hỗ trợ yêu cầu này. Không gửi thông tin thanh toán.','Your name, email and messages are saved to support this enquiry. Do not send payment details.')}</small></>}<label>{t('Tin nhắn','Message')}<textarea required minLength={1} maxLength={2000} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button className="btn" disabled={busy||!body.trim()}>{busy?t('Đang gửi…','Sending…'):t('Gửi tin nhắn','Send message')}</button></form></>}</dialog></>;
}
export function ConsultationInbox(){
 const [selected,setSelected]=useState('');const [body,setBody]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const threads=useQuery({queryKey:['consultation-inbox'],refetchInterval:4000,queryFn:async()=>{const {data,error}=await supabase!.from('consultations').select('id,name,email,created_at').order('created_at',{ascending:false});if(error)throw error;return data as Thread[];}});
 const messages=useQuery({queryKey:['consultation-admin',selected],enabled:!!selected,refetchInterval:4000,queryFn:async()=>{const {data,error}=await supabase!.from('consultation_messages').select('id,body,sender,created_at').eq('conversation_id',selected).order('id');if(error)throw error;return data as Message[];}});
 async function reply(e:React.FormEvent){e.preventDefault();if(busy||!selected||!body.trim())return;setBusy(true);setError('');try{const {error}=await supabase!.from('consultation_messages').insert({conversation_id:selected,sender:'admin',body:body.trim()});if(error)throw error;setBody('');await messages.refetch();}catch{setError('Chưa gửi được trả lời. Vui lòng thử lại.');}finally{setBusy(false);}}
 return <section className="demo-admin"><h2>Hộp thư tư vấn trực tuyến</h2><p>Chọn khách để đọc và trả lời. Hội thoại cập nhật mỗi 4 giây; khách xem phản hồi trong cửa sổ tư vấn trên website.</p>{threads.isError&&<p role="alert">Chưa tải được hộp thư. Kiểm tra kết nối và chạy schema.sql mới.</p>}{threads.isLoading&&<p>Đang tải…</p>}{threads.data?.length===0&&<p>Chưa có hội thoại.</p>}<div className="checkout-actions">{threads.data?.map(c=><button className="btn ghost" aria-pressed={selected===c.id} key={c.id} onClick={()=>{setSelected(c.id);setBody('');setError('');}}>{c.name} · {c.email}</button>)}</div>{selected&&<><div className="consultation-messages">{messages.isError&&<p role="alert">Chưa tải được tin nhắn.</p>}{messages.data?.map(m=><article className={`consultation-message ${m.sender==='admin'?'from-team':'from-visitor'}`} key={m.id}><strong>{m.sender==='admin'?'Nhóm tổ chức':'Khách'}</strong><p>{m.body}</p><small>{new Date(m.created_at).toLocaleString('vi-VN')}</small></article>)}</div><form className="checkout-form" onSubmit={reply}><label>Trả lời khách<textarea required maxLength={2000} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button className="btn" disabled={busy||!body.trim()}>{busy?'Đang gửi…':'Gửi trả lời'}</button></form></>}</section>;
}
