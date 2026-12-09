import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './components/HomePage';
import BottomNav from './components/BottomNav';
import VoiceFooter from './components/VoiceFooter';
import SiteFooter from './components/SiteFooter';
import { initReveal } from './reveal';
import { useAuth } from './context/AuthContext';

const Onboarding=lazy(()=>import('./components/Onboarding'));
const IntelligenceMatch=lazy(()=>import('./components/IntelligenceMatch'));
const IntelligenceScoreboard=lazy(()=>import('./components/IntelligenceScoreboard'));
const MatchDetails=lazy(()=>import('./components/MatchDetails'));
const CompetitionHub=lazy(()=>import('./components/CompetitionHub'));
const CompetitionPage=lazy(()=>import('./components/CompetitionPage'));
const NewsHub=lazy(()=>import('./components/NewsHub'));
const ArticlePage=lazy(()=>import('./components/ArticlePage'));
const AuthModal=lazy(()=>import('./components/AuthModal'));
const ProfileDrawer=lazy(()=>import('./components/ProfileDrawer'));

function RouteSkeleton(){return <main className="page route-skeleton" aria-busy="true"><div className="route-skeleton-line wide"/><div className="route-skeleton-line"/><div className="route-skeleton-card"/><div className="route-skeleton-card short"/></main>}

export default function App(){
  const { user }=useAuth();
  const [authOpen,setAuthOpen]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);
  const [lang,setLang]=useState(()=>localStorage.getItem('lang')||'en');
  const location=useLocation();
  const [welcome,setWelcome]=useState(()=>{try{return localStorage.getItem('fetan-welcome-v3')!=='done'}catch{return true}});
  const finishWelcome=()=>{try{localStorage.setItem('fetan-welcome-v3','done')}catch{}setWelcome(false)};

  useEffect(()=>{document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';localStorage.setItem('theme','dark')},[]);
  useEffect(()=>{document.documentElement.lang=lang;localStorage.setItem('lang',lang)},[lang]);
  useEffect(()=>{if(location.hash){const id=location.hash.slice(1);requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:'auto',block:'start'}));}else window.scrollTo({top:0,behavior:'auto'});},[location.pathname,location.hash]);

  useEffect(()=>initReveal(),[]);

  const openProfile=useCallback(()=>user?setProfileOpen(true):setAuthOpen(true),[user]);
  const toggleLang=useCallback(()=>setLang(x=>x==='en'?'am':'en'),[]);
  const needAuth=useCallback(()=>setAuthOpen(true),[]);

  if(welcome)return <Suspense fallback={<RouteSkeleton/>}><Onboarding lang={lang} onLanguage={setLang} onDone={finishWelcome}/></Suspense>;
  return <>
    <Header lang={lang} onToggleLang={toggleLang} onAuth={needAuth} onProfile={openProfile}/>
    <Suspense fallback={<RouteSkeleton/>}>
      <Routes>
        <Route path="/" element={<HomePage lang={lang} onNeedAuth={needAuth}/>}/>
        <Route path="/global-scores" element={<IntelligenceScoreboard/>}/>
        <Route path="/global-scores/match/:id" element={<IntelligenceMatch/>}/>
        <Route path="/match/:id" element={<MatchDetails onNeedAuth={needAuth}/>}/>
        <Route path="/competitions" element={<CompetitionHub lang={lang}/>}/>
        <Route path="/competition/:slug" element={<CompetitionPage lang={lang}/>}/>
        <Route path="/news" element={<NewsHub lang={lang}/>}/>
        <Route path="/news/:slug" element={<ArticlePage lang={lang} onToggleLang={toggleLang} onOpenProfile={openProfile}/>}/>
        <Route path="*" element={<HomePage lang={lang} onNeedAuth={needAuth}/>}/>
      </Routes>
    </Suspense>
    <SiteFooter/>
    <VoiceFooter/>
    <BottomNav onProfile={openProfile} onAuth={needAuth}/>
    {authOpen&&<Suspense fallback={null}><AuthModal open onClose={()=>setAuthOpen(false)}/></Suspense>}
    {profileOpen&&<Suspense fallback={null}><ProfileDrawer open onClose={()=>setProfileOpen(false)}/></Suspense>}
  </>;
}
