import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BarChart3, CalendarClock, CircleAlert, Clock3, MapPin, RefreshCw, Share2, Shield, Shirt, Trophy } from 'lucide-react';
import '../intelligence-match.css';
import TacticalVision from './TacticalVision';
import PlayerIntelligence from './PlayerIntelligence';
import {MatchTimeline, MatchStatistics} from './MatchIntelligence';

const tabs=[['overview','Overview'],['timeline','Timeline'],['lineups','Lineups'],['stats','Statistics'],['players','Players']];
const labels={scheduled:'Scheduled',live:'In progress',halftime:'Half-time',finished:'Full-time',postponed:'Postponed',cancelled:'Cancelled',suspended:'Suspended',awarded:'Awarded',unknown:'Status unavailable'};
const time=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
const initials=name=>String(name||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
export default function IntelligenceMatch(){
 const {id}=useParams(),[params]=useSearchParams(),date=params.get('date')||'';
 const key=id+':'+date;
 const [entry,setEntry]=useState(null),[tab,setTab]=useState('overview'),[error,setError]=useState(''),[loading,setLoading]=useState(true),[reload,setReload]=useState(0),[notice,setNotice]=useState('');
 useEffect(()=>{
  const ctrl=new AbortController();let busy=false,active=true,last=0,interval=300000;
  setLoading(true);setError('');setNotice('');setTab('overview');
  async function load(){
   if(busy||!active)return;
   busy=true;last=Date.now();
   try{
    const response=await fetch('/api/fetan/intelligence/matches/'+encodeURIComponent(id)+'?date='+encodeURIComponent(date),{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)])});
    if(!response.ok)throw Error(response.status===404?'Match not returned for this date.':'Match feed is temporarily unavailable.');
    const payload=await response.json();
    if(payload.match?.id!==id||payload.date!==date)throw Error('Invalid match response.');
    if(active){setEntry({...payload,key});setError('');interval=payload.delayed?300000:60000}
   }catch(e){if(active&&!ctrl.signal.aborted){setError(e.message);setEntry(old=>old&&Date.now()-Date.parse(old.fetchedAt)<=3600000?old:null)}}
   finally{busy=false;if(active)setLoading(false)}
  }
  const visible=()=>{if(document.visibilityState==='visible'&&Date.now()-last>=interval)load()};
  load();const timer=setInterval(visible,60000);
  document.addEventListener('visibilitychange',visible);
  return()=>{active=false;ctrl.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible)};
 },[id,date,reload,key]);
 const current=entry?.key===key?entry:null,m=current?.match;
 async function share(){try{if(navigator.share)await navigator.share({title:m?m.home.name+' vs '+m.away.name:'FETAN Match',url:location.href});else{await navigator.clipboard.writeText(location.href);setNotice('Match link copied')}}catch(e){if(e.name!=='AbortError')setNotice('Sharing unavailable. Copy the address from your browser.')}}
 return <main className="page intelligence-match">
 <div className="im-toolbar"><Link to="/global-scores"><ArrowLeft size={17}/> Scores</Link><span>FETAN / MATCHDAY</span><button aria-label="Share match" onClick={share}><Share2 size={18}/></button><button aria-label="Refresh match" disabled={loading} onClick={()=>setReload(x=>x+1)}><RefreshCw size={18}/></button></div>
 {notice&&<p role="status">{notice}</p>}
 {loading&&!m&&<div className="im-panel" aria-busy="true"><div className="loading-shimmer"/><div className="loading-shimmer short"/></div>}
 {error&&<div className="im-warning" role="status"><CircleAlert size={18}/><span>{error} {m?'Showing previously retrieved information.':''}</span></div>}
 {m&&<>
 <section className="im-hero"><div className="im-kicker"><Trophy size={16}/>{m.competition.name}{m.matchday!=null?' · Matchday '+m.matchday:''}</div>
 <div className="im-scoreboard"><div className="im-team"><span className="im-crest">{initials(m.home.name)}</span><strong>{m.home.name}</strong></div><div className="im-score"><strong>{m.home.score??'—'}<span>:</span>{m.away.score??'—'}</strong><b>{labels[m.status]||labels.unknown}</b><small>{time.format(new Date(m.kickoffAt))}</small></div><div className="im-team"><span className="im-crest">{initials(m.away.name)}</span><strong>{m.away.name}</strong></div></div>
 <p className="im-source">{current.delayed?'Delayed feed':'Live-entitled feed'}{current.stale||error?' · Cached snapshot':''} · Retrieved {new Date(current.fetchedAt).toLocaleTimeString()}</p></section>
 <nav className="im-tabs" aria-label="Match sections">{tabs.map(([k,label])=><button key={k} aria-pressed={tab===k} className={tab===k?'active':''} onClick={()=>setTab(k)}>{label}</button>)}</nav>
 {tab==='overview'?<div className="im-grid"><section className="im-panel"><h3><CalendarClock size={18}/> Match information</h3><dl><div><dt>Kickoff</dt><dd>{time.format(new Date(m.kickoffAt))}</dd></div><div><dt>Venue</dt><dd>{m.venue||'Not provided'}</dd></div><div><dt>Stage</dt><dd>{m.stage?.replaceAll('_',' ')||'Not provided'}</dd></div><div><dt>Officials</dt><dd>{m.referees?.map(r=>r.name).join(', ')||'Not provided'}</dd></div></dl></section><section className="im-panel"><h3><Clock3 size={18}/> Score breakdown</h3><dl><div><dt>Half-time</dt><dd>{m.halfTime?.home??'—'} : {m.halfTime?.away??'—'}</dd></div><div><dt>{m.status==='finished'?'Full-time':'Reported score'}</dt><dd>{m.home.score??'—'} : {m.away.score??'—'}</dd></div></dl></section></div>:tab==='lineups'?<TacticalVision key={key} match={m}/>:tab==='timeline'?<MatchTimeline key={key} match={m}/>:tab==='stats'?<MatchStatistics match={m}/>:tab==='players'?<PlayerIntelligence key={key} match={m}/>:<section className="im-panel im-empty">{tab==='lineups'?<Shirt size={30}/>:tab==='timeline'?<Clock3 size={30}/>:<BarChart3 size={30}/>}<h3>{tabs.find(([k])=>k===tab)?.[1]} unavailable</h3><p>This match feed does not supply verified {tab==='stats'?'match statistics':tab==='ratings'?'player ratings':tab==='lineups'?'starting lineups or formations':'match events'}. No values or players are generated.</p></section>}
 <p className="im-source"><Shield size={13}/> <a href="https://www.football-data.org/" rel="noreferrer" target="_blank">Football data provided by football-data.org</a></p></>}
 </main>
}
