import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Pulse from './Pulse';
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw, Shield } from 'lucide-react';
const leagues=[['','All competitions'],['PL','Premier League'],['CL','Champions League'],['EL','Europa League'],['WC','World Cup'],['PD','La Liga'],['BL1','Bundesliga'],['SA','Serie A'],['FL1','Ligue 1'],['PPL','Primeira Liga'],['DED','Eredivisie'],['BSA','Brasileirão']];
const dateKey=d=>d.toISOString().slice(0,10);
const addDay=(date,n)=>dateKey(new Date(Date.parse(date)+n*86400000));
const time=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
export default function IntelligenceScoreboard(){
 const [date,setDate]=useState(()=>dateKey(new Date()));
 const [league,setLeague]=useState('');
 const [filter,setFilter]=useState('all');
 const [feed,setFeed]=useState(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const [refresh,setRefresh]=useState(0);
 const [status,setStatus]=useState(null);
 useEffect(()=>{const c=new AbortController();fetch('/api/fetan/intelligence/status',{signal:c.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setStatus).catch(()=>{});return()=>c.abort()},[]);
 useEffect(()=>{
  const c=new AbortController();let active=true,busy=false,lastRequest=0;
  setLoading(true);setError('');
  async function load(){
   if(busy||c.signal.aborted)return;
   busy=true;lastRequest=Date.now();
   try{
    const r=await fetch('/api/fetan/intelligence/matches?date='+encodeURIComponent(date),{signal:AbortSignal.any([c.signal,AbortSignal.timeout(12000)]),cache:'default'});
    if(!r.ok)throw Error('Verified data is temporarily unavailable.');
    const data=await r.json();if(!Array.isArray(data.matches))throw Error('Invalid feed');
    if(active){setFeed(data);setError('')}
   }catch(e){if(active&&!c.signal.aborted){setError(e.message||'Unable to load matches.');setFeed(previous=>previous&&Date.now()-Date.parse(previous.fetchedAt)<=3600000?previous:null)}}
   finally{busy=false;if(active)setLoading(false)}
  }
  const interval=status?.liveEntitlement?60000:300000;
  const onVisible=()=>{if(document.visibilityState==='visible'&&Date.now()-lastRequest>=interval)load()};
  load();const timer=setInterval(onVisible,interval);
  document.addEventListener('visibilitychange',onVisible);
  return()=>{active=false;c.abort();clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
 },[date,refresh,status?.liveEntitlement]);
 const current=feed?.date===date?feed:null;
 const rows=(current?.matches||[]).filter(m=>(!league||m.competition.code===league)&&(filter==='all'||(filter==='live'&&['live','halftime'].includes(m.status))||(filter==='finished'&&['finished','awarded'].includes(m.status))||(filter==='upcoming'&&m.status==='scheduled')));
 const groups=Map.groupBy?Map.groupBy(rows,m=>m.competition.name):rows.reduce((map,m)=>{const a=map.get(m.competition.name)||[];a.push(m);map.set(m.competition.name,a);return map},new Map());
 const today=dateKey(new Date()),min=addDay(today,-7),max=addDay(today,7);
 return <main className="page" id="global-scoreboard">
 <div className="fetan-match-toolbar"><div><Link to="/" className="mini-refresh"><ArrowLeft size={15}/> Match center</Link><span className="eyebrow">FETAN / INTELLIGENCE</span><h2>Global <em>Scoreboard.</em></h2><p>One place for international football.</p></div><button className="mini-refresh" onClick={()=>setRefresh(x=>x+1)} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
 <Pulse feed={current}/>
 <div className="league-switcher" aria-label="Competitions">{leagues.map(([code,name])=><button key={code} className={code===league?'active':''} aria-pressed={code===league} onClick={()=>setLeague(code)}>{name}</button>)}</div>
 <div className="matchday-quick-actions"><button className="mini-refresh" aria-label="Previous day" disabled={date<=min} onClick={()=>setDate(addDay(date,-1))}><ChevronLeft size={18}/></button><input type="date" aria-label="UTC match date" min={min} max={max} value={date} onChange={e=>{if(e.target.value&&e.target.value>=min&&e.target.value<=max)setDate(e.target.value)}}/><button className="mini-refresh" aria-label="Next day" disabled={date>=max} onClick={()=>setDate(addDay(date,1))}><ChevronRight size={18}/></button><button className="matchday-today" onClick={()=>setDate(today)}>Today</button></div>
 <p className="free-feed-note">Dates in UTC; kickoff times in your device timezone. Coverage varies by subscription. {current?.delayed?'Delayed feed. ':''}{current?.stale?'Cached results — refresh unavailable. ':''}{current&&'Retrieved '+new Date(current.fetchedAt).toLocaleTimeString()+'. '}<a href="https://www.football-data.org/" target="_blank" rel="noreferrer">Football data provided by football-data.org</a>.</p>
 <div className="filters">{['all','live','upcoming','finished'].map(f=><button key={f} aria-pressed={filter===f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f==='live'?'In progress':f[0].toUpperCase()+f.slice(1)}</button>)}</div>
 {error&&<div className="league-card empty-day" role="status"><b>{status?.configured===false?'Football feed not configured':error}</b><p>{current?'Previously retrieved results shown below; not current.':'No scores are guessed. Check again when an authorized feed is available.'}</p></div>}
 {loading&&!current?<div className="league-card loading-card" aria-busy="true"><div className="loading-shimmer"/><div className="loading-shimmer short"/></div>:!rows.length&&!error?<div className="league-card empty-day"><Shield size={24}/><b>No matches returned</b><p>Try another competition or date. This does not guarantee there are no fixtures.</p></div>:null}
 {[...groups].map(([name,matches])=><section className="league-card" key={name}><div className="league-head"><div className="league-identity"><Shield size={18}/><b>{name}</b></div></div>{matches.map(m=><Link className="match-row" style={{textDecoration:'none',color:'inherit'}} key={m.id} to={'/global-scores/match/'+encodeURIComponent(m.id)+'?date='+encodeURIComponent(date)} aria-label={m.home.name+' versus '+m.away.name}><span>{m.status==='scheduled'?time.format(new Date(m.kickoffAt)):m.status.replaceAll('_',' ')}</span><span className="mini-teams"><span>{m.home.name}</span><span>{m.away.name}</span></span><span className="mini-score"><b>{m.home.score??'—'}</b><b>{m.away.score??'—'}</b></span></Link>)}</section>)}
 </main>
}
