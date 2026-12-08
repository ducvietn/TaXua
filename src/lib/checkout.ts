export type Locale = 'vi' | 'en';
export type Selection = { date: string; guests: number; package: string; extras: string[]; items: Record<string, number>; coupon: string };
export const packages = [
 { id: 'standard', vi: 'Hành trình tiêu chuẩn', en: 'Standard journey', price: 0 },
 { id: 'one-to-one', vi: 'Workshop riêng 1–1', en: 'One-to-one workshop', price: 900000 },
 { id: 'private', vi: 'Cặp đôi / gia đình / nhóm riêng', en: 'Couple / family / private group', price: 600000 },
 { id: 'educational', vi: 'Đoàn giáo dục / nghiên cứu', en: 'Education / research group', price: 300000 },
];
export const extras = [
 { id: 'bath', vi: 'Tắm lá thêm ngoài lịch', en: 'Additional herbal bath', price: 150000 },
 { id: 'foot', vi: 'Ngâm chân thêm ngoài lịch', en: 'Additional herbal foot soak', price: 80000 },
 { id: 'tea', vi: 'Buổi trà Shan Tuyết mở rộng', en: 'Extended Shan Tuyết tea session', price: 120000 },
];
export const products = [
 { id: 'pouch', vi: 'Túi vải chàm', en: 'Indigo pouch', price: 250000, textVi: 'Túi nhỏ đựng vật dụng, lấy cảm hứng từ vải chàm và hoa văn sáp ong.', textEn: 'A small everyday pouch inspired by indigo cloth and beeswax motifs.' },
 { id: 'scarf', vi: 'Khăn chàm', en: 'Indigo scarf', price: 450000, textVi: 'Khăn vải tông chàm; chất liệu và kích thước thực tế cần xác nhận.', textEn: 'An indigo-toned scarf; actual fabric and dimensions need confirmation.' },
 { id: 'cover', vi: 'Bìa sổ thủ công', en: 'Handmade book cover', price: 180000, textVi: 'Bìa vải cho cuốn sổ mang theo; mẫu trưng bày trong danh mục demo.', textEn: 'A fabric cover for a travel notebook, offered in this demo catalogue.' },
];
export function localDate(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function departureValid(date: string, now = new Date()) {
 const d = new Date(`${date}T00:00:00`);
 return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(d.getTime()) && localDate(d) === date && date > localDate(now);
}
export function quote(s: Selection, now = new Date()) {
 if (!Number.isInteger(s.guests) || s.guests < 1 || s.guests > 100 || !packages.some(p => p.id === s.package)) throw new Error('Invalid selection');
 const days = (Date.UTC(...dateParts(s.date)) - Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())) / 86400000;
 const early = Number.isFinite(days) && days >= 30;
 const group = s.guests >= 4;
 const unit = early || group ? 6500000 : 7100000;
 const base = unit * s.guests;
 const upgrade = packages.find(p => p.id === s.package)!.price * s.guests;
 const addons = extras.filter(e => s.extras.includes(e.id)).reduce((a,e) => a + e.price*s.guests,0);
 const merchandise = products.reduce((a,p) => { const n=s.items[p.id]??0; if(!Number.isInteger(n)||n<0||n>20) throw new Error('Invalid quantity'); return a+p.price*n; },0);
 const coupon = s.coupon.trim().toUpperCase();
 const rate = coupon === 'RETURN10' ? .1 : coupon === 'FRIEND5' ? .05 : 0;
 const discount = Math.round(base*rate);
 return { early, group, unit, base, upgrade, addons, merchandise, discount, rate, total: base+upgrade+addons+merchandise-discount, couponValid: !coupon || rate>0 };
}
function dateParts(s: string): [number,number,number] { const [y,m,d]=s.split('-').map(Number);return [y,m-1,d]; }
export function money(n: number, lang: Locale) { return new Intl.NumberFormat(lang==='vi'?'vi-VN':'en-US',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(n); }
export type DemoOrder = { reference: string; createdAt: string; name: string; email: string; language: Locale; selection: Selection; pricing: ReturnType<typeof quote>; method: string; paymentStatus: 'simulated'; };
export function bookingReference(reference: string) { return reference.replace(/^DEMO-/, 'HD-'); }
export function confirmationText(order: DemoOrder) {
 const en = order.language==='en';
 return [en?'YOUR BOOKING DETAILS':'THÔNG TIN ĐẶT TOUR',`${bookingReference(order.reference)} · ${new Date(order.createdAt).toLocaleString(en?'en-GB':'vi-VN')}`,`${order.name} <${order.email}>`,`${order.selection.date} · ${order.selection.guests} ${en?'guests':'khách'}`,`${en?'Package':'Gói'}: ${packages.find(p=>p.id===order.selection.package)?.[order.language]}`,`${en?'Additional services':'Dịch vụ thêm'}: ${extras.filter(p=>order.selection.extras.includes(p.id)).map(p=>p[order.language]).join(', ') || '—'}`,`${en?'Craft items':'Đồ thủ công'}: ${products.filter(p=>order.selection.items[p.id]>0).map(p=>`${p[order.language]} × ${order.selection.items[p.id]}`).join(', ') || '—'}`,`${en?'Total':'Tổng cộng'}: ${money(order.pricing.total,order.language)}`,en?'Payment: not collected. Departure and availability await confirmation.':'Thanh toán: chưa thu tiền. Lịch khởi hành và chỗ trống đang chờ xác nhận.','',en?'Day 1: 04:30 Hanoi departure; 12:00 lunch; 14:30 materials walk; 18:00 homestay, bath and dinner.':'Ngày 1: 04:30 rời Hà Nội; 12:00 ăn trưa; 14:30 tìm hiểu nguyên liệu; 18:00 homestay, tắm lá và ăn tối.',en?'Day 2: 07:30 breakfast; 08:30 weaving; 10:00 beeswax batik; 12:00 lunch; 13:30 indigo dyeing; 18:00 dinner and foot soak.':'Ngày 2: 07:30 ăn sáng; 08:30 dệt; 10:00 vẽ sáp ong; 12:00 ăn trưa; 13:30 nhuộm chàm; 18:00 ăn tối và ngâm chân.',en?'Day 3: 05:30 optional cloud walk or fireside tea; 08:00 remove wax and finish; 10:30 farewell lunch; 12:30–19:30 return to Hanoi.':'Ngày 3: 05:30 ngắm mây hoặc trà bên bếp; 08:00 tháo sáp, hoàn thiện; 10:30 bữa trưa chia tay; 12:30–19:30 về Hà Nội.',en?'Unsafe weather: operator cancellation offers free rescheduling or full deposit refund under confirmed terms.':'Thời tiết nguy hiểm: nếu đơn vị tổ chức huỷ, đổi lịch miễn phí hoặc hoàn 100% cọc theo điều khoản được xác nhận.'].join('\n');
}
export function downloadConfirmation(order: DemoOrder) {
 const url=URL.createObjectURL(new Blob(['\uFEFF'+confirmationText(order)],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=`${bookingReference(order.reference)}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
