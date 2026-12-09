import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { ArrowUpRight, ArrowDown, Mountain, Menu, X, Clock, Users, Leaf, ShieldCheck, Check } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getTours } from './lib/api';
import { content, image } from './lib/content';
import type { Language } from './lib/content';
import BookingForm from './components/BookingForm';
import Consultation from './components/Consultation';
import ExperiencePages, { Media } from './components/ExperiencePages';
const Admin = lazy(() => import('./components/Admin'));
const languageStorageKey = 'hang-dong-language';
const detailIcons = [Clock, Users, Leaf, ShieldCheck];

function initialLanguage(): Language {
 try {
  return window.localStorage.getItem(languageStorageKey) === 'en' ? 'en' : 'vi';
 } catch {
  return 'vi';
 }
}

function Home({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
 const c = content[language];
 const [menu, setMenu] = useState(false);
 const [day, setDay] = useState(0);
 const menuButton = useRef<HTMLButtonElement>(null);
 const header = useRef<HTMLElement>(null);
 const tabs = useRef<(HTMLButtonElement | null)[]>([]);
 const tour = useQuery({ queryKey: ['tours'], queryFn: getTours });

 useEffect(() => {
  if (!menu) return;
  const closeOnEscape = (event: globalThis.KeyboardEvent) => {
   if (event.key === 'Escape') {
    setMenu(false);
    menuButton.current?.focus();
   }
  };
  const closeOutside = (event: PointerEvent) => {
   if (event.target instanceof Node && !header.current?.contains(event.target)) setMenu(false);
  };
  const desktop = window.matchMedia('(min-width: 901px)');
  const closeOnDesktop = () => { if (desktop.matches) setMenu(false); };
  document.addEventListener('keydown', closeOnEscape);
  document.addEventListener('pointerdown', closeOutside);
  desktop.addEventListener('change', closeOnDesktop);
  return () => {
   document.removeEventListener('keydown', closeOnEscape);
   document.removeEventListener('pointerdown', closeOutside);
   desktop.removeEventListener('change', closeOnDesktop);
  };
 }, [menu]);

 function navigateDay(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  let next: number;
  switch (event.key) {
   case 'ArrowRight': next = (index + 1) % c.days.length; break;
   case 'ArrowLeft': next = (index + c.days.length - 1) % c.days.length; break;
   case 'Home': next = 0; break;
   case 'End': next = c.days.length - 1; break;
   default: return;
  }
  event.preventDefault();
  setDay(next);
  tabs.current[next]?.focus();
 }

 return <>
  <a className="skip-link" href="#main-content" style={{ position: 'fixed', top: 8, left: 8, zIndex: 1000, padding: '12px 18px', background: '#f8faf8', color: '#17363b', transform: 'translateY(-200%)' }} onFocus={event => { event.currentTarget.style.transform = 'translateY(0)'; }} onBlur={event => { event.currentTarget.style.transform = 'translateY(-200%)'; }}>{c.skip}</a>
  <div className="topbar">{c.topbar}</div>
  <header ref={header} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenu(false); }}>
   <Link className="brand" to="/" onClick={() => setMenu(false)}><Mountain size={32} aria-hidden="true"/><span>Tà Xùa beyond the clouds<small>{c.brand}</small></span></Link>
   <nav id="main-navigation" aria-label={c.navigation} className={menu ? 'open' : ''}>{c.nav.map((label, i) => <a key={i} href={['#journey', '#story', '#details'][i]} onClick={() => setMenu(false)}>{label}</a>)}</nav>
   <Link className="btn small" to="/booking" onClick={() => setMenu(false)}>{language === 'vi' ? 'Đặt tour' : 'Book a journey'} <ArrowUpRight size={16} aria-hidden="true"/></Link>
   <div className="language-switch" role="group" aria-label={c.language}>{(['vi', 'en'] as const).map(value => <button key={value} type="button" lang={value} aria-label={value === 'vi' ? 'Tiếng Việt' : 'English'} aria-pressed={language === value} onClick={() => { setLanguage(value); setMenu(false); }}>{value.toUpperCase()}</button>)}</div>
   <button ref={menuButton} className="menu" type="button" aria-label={menu ? c.closeMenu : c.openMenu} aria-expanded={menu} aria-controls="main-navigation" onClick={() => setMenu(value => !value)}>{menu ? <X aria-hidden="true"/> : <Menu aria-hidden="true"/>}</button>
  </header>
  <main id="main-content" tabIndex={-1}>
   <section className="hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(8,29,32,.76),rgba(8,29,32,.16)),url(${image})` }}>
    <motion.div className="hero-inner" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8 }}><p className="overline">{c.location} · {c.facts[0]}</p><h1 style={{ whiteSpace: 'pre-line' }}>{c.heroTitle}</h1><p>{c.heroText}</p><a className="btn light" href="#journey">{c.explore} <ArrowDown size={17} aria-hidden="true"/></a></motion.div>
   </section>
   <section className="section story" id="story"><div><p className="overline">{c.storyOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.storyTitle}</h2></div><div className="story-copy"><p className="intro">{c.storyIntro}</p>{c.storyText.map(text => <p key={text}>{text}</p>)}<a className="inline-link" href="#journey">{c.storyLink} <ArrowUpRight size={18} aria-hidden="true"/></a></div></section>
   <section className="journey section" id="journey">
    <div className="section-head"><div><p className="overline">{c.journeyOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.journeyTitle}</h2></div><p>{c.journeyText}</p></div>
    <div className="day-tabs" role="tablist" aria-label={c.itinerary} aria-orientation="horizontal">{c.days.map((d, i) => <button key={i} ref={element => { tabs.current[i] = element; }} type="button" role="tab" tabIndex={day === i ? 0 : -1} aria-selected={day === i} id={`tab-${i}`} aria-controls={`day-panel-${i}`} onKeyDown={event => navigateDay(event, i)} onClick={() => setDay(i)}>{c.day} {i + 1}<span>{d.title}</span></button>)}</div>
    {c.days.map((d, i) => <div key={i} className="day-panel" id={`day-panel-${i}`} role="tabpanel" aria-labelledby={`tab-${i}`} tabIndex={0} hidden={day !== i} style={day !== i ? { display: 'none' } : undefined}><img src={d.image} alt={c.imageAlt} loading="lazy"/><div><p className="overline">{d.subtitle}</p><h3>{d.title}</h3><p>{d.text}</p><ul className="timeline">{d.times.map(time => <li key={time}>{time}</li>)}</ul><small>{c.scheduleNote}</small></div></div>)}
   </section>
   <section className="craft section"><div className="craft-word">{c.craftWord}</div><div><p className="overline">{c.craftOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.craftTitle}</h2><p>{c.craftText}</p><div className="craft-tags">{c.craftTags.map(tag => <span key={tag}>{tag}</span>)}</div></div></section>
   <section className="section" id="details"><div className="section-head"><div><p className="overline">{c.detailsOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.detailsTitle}</h2></div></div><div className="info-grid">{c.details.map(([title, text], i) => { const Icon = detailIcons[i]; return <article key={i}><Icon size={25} aria-hidden="true"/><h3>{title}</h3><p>{text}</p></article>; })}</div></section>
   <section className="booking section" id="booking"><div><p className="overline">{c.bookingOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.bookingTitle}</h2><ul className="included">{c.included.map(text => <li key={text}><Check size={16} aria-hidden="true"/>{text}</li>)}</ul></div><BookingForm language={language} tour={tour.data?.[0]} loading={tour.isFetching} error={tour.isError} retry={() => { void tour.refetch(); }}/></section>
   <section className="section faq"><div><p className="overline">{c.faqOverline}</p><h2 style={{ whiteSpace: 'pre-line' }}>{c.faqTitle}</h2></div><div>{c.faq.map(([question, answer], i) => <details key={i}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
   <section className="section demo-invite"><p className="overline">{language==='vi'?'ĐẶT TOUR TRỰC TUYẾN':'ONLINE BOOKING'}</p><h2>{language==='vi'?'Thử thiết kế chuyến đi của bạn.':'Try building your journey.'}</h2><p>{language==='vi'?'Chọn ngày, gói, dịch vụ và đồ thủ công; xem ưu đãi và gửi thông tin chuyến đi. Lịch khởi hành và chỗ trống được xác nhận riêng.':'Choose dates, packages, extras and crafts; view offers and submit your journey details. Departure and availability are confirmed separately.'}</p><Link className="btn" to="/booking">{language==='vi'?'Mở công cụ đặt tour':'Open booking planner'}<ArrowUpRight size={18}/></Link><Link className="inline-link" to="/makers">{language==='vi'?'Nghệ nhân & cộng đồng':'Makers & community'}</Link></section>
   <Media language={language}/>
   <p className="image-note">{language === 'vi' ? <>Ảnh Tà Xùa: <a href="https://commons.wikimedia.org/wiki/File:Tr%C3%AAn_m%C3%A2y_T%C3%A0_X%C3%B9a_-_NKS.png">NKSTTSSHNVN, CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:S%E1%BB%91ng_l%C6%B0ng_kh%E1%BB%A7ng_long_T%C3%A0_X%C3%B9a.jpg">NKSTTSSHNVN, CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:T%C3%A0_X%C3%B9a_in_morning_mist.png">NKSTTSSHNVN, CC BY-SA</a>.</> : <>Tà Xùa photographs: <a href="https://commons.wikimedia.org/wiki/File:Tr%C3%AAn_m%C3%A2y_T%C3%A0_X%C3%B9a_-_NKS.png">NKSTTSSHNVN, CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:S%E1%BB%91ng_l%C6%B0ng_kh%E1%BB%A7ng_long_T%C3%A0_X%C3%B9a.jpg">NKSTTSSHNVN, CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:T%C3%A0_X%C3%B9a_in_morning_mist.png">NKSTTSSHNVN, CC BY-SA</a>.</>}</p>
  </main>
  <footer><Link className="brand" to="/"><Mountain aria-hidden="true"/><span>Tà Xùa beyond the clouds<small>{c.footerTag}</small></span></Link><p>{c.footerText}</p><Link to="/admin">{c.admin}</Link></footer>
 </>;
}

function RoutePosition() {
 const { pathname, hash } = useLocation();
 useEffect(() => {
  if (hash) requestAnimationFrame(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView());
  else window.scrollTo({ top: 0, behavior: 'instant' });
 }, [pathname, hash]);
 return null;
}

export default function App() {
 const [language, setLanguage] = useState<Language>(initialLanguage);
 const c = content[language];
 useEffect(() => {
  try { window.localStorage.setItem(languageStorageKey, language); } catch { /* Language switching also works without storage. */ }
  document.documentElement.lang = language;
  document.title = c.title;
  let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!description) {
   description = document.createElement('meta');
   description.name = 'description';
   document.head.appendChild(description);
  }
  description.content = c.description;
 }, [language, c.title, c.description]);
 return <MotionConfig reducedMotion="user"><BrowserRouter><RoutePosition/><Routes><Route path="/" element={<Home language={language} setLanguage={setLanguage}/>}/>{(['journey','makers','booking','shop'] as const).map(page=><Route key={page} path={`/${page}`} element={<ExperiencePages page={page} language={language} setLanguage={setLanguage}/>}/>)}<Route path="/admin" element={<Suspense fallback={<p className="section" role="status">{c.loadingAdmin}</p>}><Admin/></Suspense>}/><Route path="*" element={<main className="section"><h1>{c.notFound}</h1><Link to="/">{c.home}</Link></main>}/></Routes><Consultation language={language}/></BrowserRouter></MotionConfig>;
}
