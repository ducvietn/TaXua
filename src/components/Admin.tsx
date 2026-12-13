import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import DemoOrders from './DemoOrders';
import FeedbackInbox from './FeedbackInbox';
import { ConsultationInbox } from './Consultation';
import { supabase } from '../lib/supabase';
import { ArrowLeft, LockKeyhole, RefreshCw, LogOut } from 'lucide-react';

type Booking = { id: string; reference: string; name: string; email: string; preferred_period: string; guests: number; trip_type: string; notes: string; status: string; created_at: string };
const statuses: Record<string, string> = { new: 'Mới', contacted: 'Đã liên hệ', confirmed: 'Đã xác nhận', cancelled: 'Đã huỷ' };

export default function Admin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [authMode, setAuthMode] = useState<'login' | 'reset' | 'recovery'>(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return params.get('type') === 'recovery' ? 'recovery' : 'login';
  });
  const qc = useQueryClient();
  const isAdmin = session?.user.app_metadata.role === 'admin';

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      if (error) setMessage('Không kiểm tra được phiên đăng nhập. Vui lòng thử lại.');
      setChecking(false);
    }).catch(() => {
      if (active) { setChecking(false); setMessage('Không kết nối được hệ thống đăng nhập.'); }
    });
    const { data } = supabase.auth.onAuthStateChange((event, value) => {
      setSession(value);
      if (event === 'PASSWORD_RECOVERY') setAuthMode('recovery');
      qc.removeQueries({ queryKey: ['admin-bookings'] });
      qc.removeQueries({ queryKey: ['admin-demo-orders'] });
      qc.removeQueries({ queryKey: ['consultation-inbox'] });
      qc.removeQueries({ queryKey: ['consultation-admin'] });
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [qc]);

  const query = useQuery({
    queryKey: ['admin-bookings', session?.user.id], enabled: !!isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase!.from('bookings')
        .select('id,reference,name,email,preferred_period,guests,trip_type,notes,status,created_at').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Booking[];
    },
  });
  useEffect(() => {
    if (!isAdmin || !supabase) return;
    const channel = supabase.channel('admin-bookings').on('postgres_changes',
      { event: '*', schema: 'public', table: 'bookings' },
      () => { void qc.invalidateQueries({ queryKey: ['admin-bookings'] }); }).subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, [isAdmin, qc]);
  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data, error } = await supabase!.from('bookings').update({ status }).eq('id', id).select('id');
      if (error || !data?.length) throw new Error('Không cập nhật được.');
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-bookings'] }),
  });

  const authenticate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setMessage(''); setBusy(true);
    try {
      if (authMode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/admin`,
        });
        setMessage(error ? 'Chưa gửi được yêu cầu. Vui lòng thử lại sau.' : 'Nếu email thuộc tài khoản đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư rác.');
      } else if (authMode === 'recovery') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) setMessage('Không đổi được mật khẩu. Liên kết có thể đã hết hạn; hãy yêu cầu liên kết mới.');
        else { setAuthMode('login'); setMessage('Đã cập nhật mật khẩu.'); }
        setPassword('');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setMessage('Email hoặc mật khẩu không đúng, hoặc tài khoản chưa được xác nhận.');
        setPassword('');
      }
    } catch { setMessage('Không kết nối được. Vui lòng thử lại.'); }
    finally { setBusy(false); }
  };
  const logout = async () => {
    if (!supabase) return;
    setMessage('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setMessage('Chưa đăng xuất được. Vui lòng thử lại.');
      else { setSearch(''); setStatusFilter('all'); setAuthMode('login'); }
    } catch { setMessage('Không kết nối được để đăng xuất. Vui lòng thử lại.'); }
  };
  const bookings = query.data ?? [];
  const visible = bookings.filter(booking =>
    (statusFilter === 'all' || booking.status === statusFilter) &&
    `${booking.name} ${booking.email} ${booking.reference}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));

  return <div className="admin">
    <header className="admin-header"><Link to="/" className="back"><ArrowLeft /> Ta Xua Beyond the Clouds</Link>
      {session && <button className="btn ghost" onClick={logout}><LogOut size={16} />Đăng xuất</button>}
    </header>
    {!supabase ? <div className="login"><LockKeyhole size={40} /><h1>Kết nối Supabase</h1><p>Hệ thống nhận đăng ký chưa được cấu hình. Vui lòng liên hệ người quản lý website.</p></div>
      : checking ? <p className="section" role="status">Đang kiểm tra phiên đăng nhập…</p>
      : !session || authMode === 'recovery' ? <form className="login" onSubmit={authenticate}>
        <LockKeyhole size={40} /><h1>{authMode === 'reset' ? 'Quên mật khẩu' : authMode === 'recovery' ? 'Đặt mật khẩu mới' : 'Đăng nhập quản trị'}</h1>
        <p>{authMode === 'reset' ? 'Nhập email tài khoản quản trị để nhận liên kết đặt lại mật khẩu.' : authMode === 'recovery' ? 'Chọn mật khẩu mới có ít nhất 8 ký tự.' : 'Tài khoản quản trị được cấp riêng bởi đơn vị vận hành.'}</p>
        {authMode !== 'recovery' && <label>Email<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200} /></label>}
        {authMode !== 'reset' && <label>{authMode === 'recovery' ? 'Mật khẩu mới' : 'Mật khẩu'}<input type="password" autoComplete={authMode === 'recovery' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} minLength={authMode === 'recovery' ? 8 : undefined} required /></label>}
        <button className="btn" disabled={busy}>{busy ? 'Đang xử lý…' : authMode === 'reset' ? 'Gửi liên kết' : authMode === 'recovery' ? 'Lưu mật khẩu' : 'Đăng nhập'}</button>
        {authMode !== 'recovery' && <button className="text-button" type="button" disabled={busy} onClick={() => { setAuthMode(authMode === 'login' ? 'reset' : 'login'); setMessage(''); setPassword(''); }}>{authMode === 'login' ? 'Quên mật khẩu?' : 'Quay lại đăng nhập'}</button>}
        {message && <p role="status">{message}</p>}
      </form>
      : !isAdmin ? <div className="login"><h1>Chưa có quyền quản trị</h1><p>Tài khoản đã đăng nhập nhưng chưa được cấp quyền. Liên hệ người quản lý dự án để được hỗ trợ.</p>{message && <p role="alert">{message}</p>}</div>
      : <main className="admin-main"><p className="overline">Ta Xua Beyond the Clouds · Quản lý yêu cầu</p><h1>Những chuyến đi sắp bắt đầu</h1>
        {message && <p role="status">{message}</p>}
        {query.isSuccess && <div className="admin-stats" aria-label="Thống kê yêu cầu">
          <div><strong>{bookings.length}</strong><span>Tổng yêu cầu</span></div>
          {Object.entries(statuses).map(([key, label]) => <div key={key}><strong>{bookings.filter(b => b.status === key).length}</strong><span>{label}</span></div>)}
        </div>}
        <div className="admin-toolbar"><input aria-label="Tìm yêu cầu" placeholder="Tìm tên, email hoặc mã…" value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label="Lọc trạng thái" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">Tất cả trạng thái</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <button className="btn ghost" disabled={query.isFetching} onClick={() => { void query.refetch(); }}><RefreshCw size={16} className={query.isFetching ? 'spin' : ''} />Làm mới</button>
        </div>
        {query.isPending ? <p role="status">Đang tải…</p> : query.isError ? <p className="error" role="alert">Không tải được đăng ký. Vui lòng bấm Làm mới để thử lại.</p> : <>
          <p className="admin-count" role="status">Hiển thị {visible.length} / {bookings.length} yêu cầu tư vấn</p>
          <div className="booking-table"><table><caption className="sr-only">Danh sách yêu cầu tư vấn tour</caption><thead><tr><th scope="col">Mã / ngày gửi</th><th scope="col">Khách</th><th scope="col">Email</th><th scope="col">Thời gian</th><th scope="col">Trạng thái</th></tr></thead>
            <tbody>{visible.map(booking => <tr key={booking.id}><td>{booking.reference}<small className="booking-date">{new Date(booking.created_at).toLocaleString('vi-VN')}</small></td><td>{booking.name}</td><td><a href={`mailto:${booking.email}`}>{booking.email}</a></td><td>{booking.preferred_period}<small className="booking-date">{booking.guests} khách · {({ standard: 'Tiêu chuẩn', private: 'Nhóm riêng', educational: 'Học tập / tổ chức' } as Record<string, string>)[booking.trip_type] ?? booking.trip_type}</small>{booking.notes && <details className="enquiry-notes"><summary>Ghi chú tư vấn</summary><p>{booking.notes}</p></details>}</td><td><select aria-label={`Trạng thái ${booking.reference}`} value={booking.status} disabled={update.isPending} onChange={e => update.mutate({ id: booking.id, status: e.target.value })}>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></td></tr>)}</tbody>
          </table>{!visible.length && <div className="admin-empty"><p>{bookings.length ? 'Không tìm thấy yêu cầu phù hợp.' : 'Chưa có yêu cầu tư vấn. Yêu cầu mới sẽ xuất hiện tại đây.'}</p>{bookings.length > 0 && <button className="btn ghost" onClick={() => { setSearch(''); setStatusFilter('all'); }}>Xoá bộ lọc</button>}</div>}</div>
        </>}
        {update.isError && <p role="alert" className="error">Cập nhật thất bại. Vui lòng thử lại.</p>}
        <DemoOrders key={session.user.id}/><FeedbackInbox/><ConsultationInbox key={`chat-${session.user.id}`}/>
      </main>}
  </div>;
}
