import {useEffect,useRef,useState} from 'react';
import {Bell,Star,X} from 'lucide-react';
import {detectPulse} from '../pulse-core.mjs';
import './Pulse.css';
function read(){try{const p=JSON.parse(localStorage.getItem('fetan-pulse-v1')||'{}');return {enabled:p.enabled===true,teams:Array.isArray(p.teams)?p.teams.filter(t=>typeof t==='string').slice(0,50):[],types:{goal:true,kickoff:true,full_time:true,red_card:true,...p.types}}}catch{return {enabled:false,teams:[],types:{goal:true,kickoff:true,full_time:true,red_card:true}}}}
export default function Pulse({feed}){
 const [prefs,setPrefs]=useState(read),[expanded,setExpanded]=useState(false),[alerts,setAlerts]=useState([]);
 const old=useRef(null),seen=useRef(new Set());
 useEffect(()=>{try{localStorage.setItem('fetan-pulse-v1',JSON.stringify(prefs))}catch{}},[prefs]);
 useEffect(()=>{if(!feed||feed.stale||feed.delayed)return;
 const previous=old.current;old.current=feed;if(!prefs.enabled||!previous||!prefs.teams.length)return;
 const next=detectPulse(previous,feed).filter(a=>prefs.types[a.type]&&a.teams.some(t=>prefs.teams.includes(t))&&!seen.current.has(a.tag));
 for(const a of next){seen.current.add(a.tag);if(seen.current.size>500)seen.current.delete(seen.current.values().next().value)}
 if(next.length)setAlerts(a=>[...next,...a].slice(0,10));
 },[feed,prefs]);
 const teams=[...new Set([...(feed?.matches||[]).flatMap(m=>[m.home.name,m.away.name]),...prefs.teams])].sort();
 return <section className="pulse-panel"><button type="button" className="pulse-head" aria-expanded={expanded} onClick={()=>setExpanded(x=>!x)}><Bell size={18}/><strong>FETAN Pulse</strong><span>{prefs.enabled?'On':'Off'}</span></button>
 {expanded&&<div className="pulse-body"><label><input type="checkbox" checked={prefs.enabled} onChange={e=>setPrefs(p=>({...p,enabled:e.target.checked}))}/> Enable in-app alerts</label><p>Alerts are shown while this scoreboard is open, for selected teams and fresh live-entitled data. Background push is not enabled by this feature.</p><div className="pulse-types">{[['goal','Score updates'],['kickoff','Kickoff'],['full_time','Full-time'],['red_card','Red cards']].map(([k,label])=><label key={k}><input type="checkbox" checked={!!prefs.types[k]} onChange={e=>setPrefs(p=>({...p,types:{...p.types,[k]:e.target.checked}}))}/>{label}</label>)}</div><strong><Star size={14}/> Follow teams</strong><div className="pulse-teams">{teams.map(t=><button key={t} type="button" aria-pressed={prefs.teams.includes(t)} onClick={()=>setPrefs(p=>({...p,teams:p.teams.includes(t)?p.teams.filter(x=>x!==t):[...p.teams,t].slice(0,50)}))}>{t}</button>)}</div>{!teams.length&&<p>Teams appear when a match feed is available.</p>}</div>}
 <div aria-live="polite">{alerts.map(a=><div className="pulse-alert" key={a.tag}><a href={a.url}><strong>{a.title}</strong><span>{a.body}</span></a><button type="button" aria-label="Dismiss alert" onClick={()=>setAlerts(rows=>rows.filter(r=>r.tag!==a.tag))}><X size={16}/></button></div>)}</div></section>
}
