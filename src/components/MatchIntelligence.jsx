import {useState} from 'react';
import {ArrowLeftRight, BarChart3, Clock3, Goal, Square} from 'lucide-react';
import './MatchIntelligence.css';
const types={REGULAR:'Goal',OWN:'Own goal',PENALTY:'Penalty goal',YELLOW:'Yellow card',YELLOW_RED:'Second yellow / red',RED:'Red card'};
const value=(v,u)=>v==null?'—':v+u;
export function MatchTimeline({match}){
 const [filter,setFilter]=useState('all');
 const events=match.insights?.timeline||[];
 const shown=events.filter(e=>filter==='all'||filter===e.type);
 return <section className="im-panel mi-panel"><h3><Clock3 size={18}/> Match timeline</h3>
 <div className="mi-filters">{[['all','All'],['goal','Goals'],['card','Cards'],['substitution','Subs']].map(([k,label])=><button key={k} type="button" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{label}</button>)}</div>
 {shown.length?<ol className="mi-events">{shown.map((e,i)=>{const Icon=e.type==='goal'?Goal:e.type==='card'?Square:ArrowLeftRight;return <li key={i} className={'mi-event '+e.side}><time>{e.minute}{e.added?'+'+e.added:''}′</time><span className={'mi-icon '+(e.type==='card'?(e.detail==='YELLOW'?'yellow':'red'):e.type)}><Icon size={18}/></span><div><small>{match[e.side].name} · {e.type==='substitution'?'Substitution':types[e.detail]||(e.type==='goal'?'Goal':'Card')}</small><strong>{e.player||'Player not supplied'}</strong>{e.playerOut&&<span>Off: {e.playerOut}</span>}{e.assist&&<span>Assist: {e.assist}</span>}</div>{e.score?.home!=null&&e.score?.away!=null&&<b className="mi-score">{e.score.home} : {e.score.away}</b>}</li>})}</ol>:<p className="mi-empty">{events.length?'No reported events in this category.':'No match events supplied. The feed may be incomplete.'}</p>}
 <p className="mi-caption">Reported events only · Coverage depends on the provider.</p></section>
}
export function MatchStatistics({match}){
 const rows=match.insights?.statistics||[];
 return <section className="im-panel mi-panel"><h3><BarChart3 size={18}/> Match statistics</h3>
 <div className="mi-compare"><strong>{match.home.name}</strong><strong>{match.away.name}</strong></div>
 {rows.length?rows.map(r=>{const known=r.home!==null&&r.away!==null,total=known?r.home+r.away:0,home=total?r.home/total*100:0;return <div className="mi-stat" key={r.key}><div><b>{value(r.home,r.unit)}</b><span>{r.label}</span><b>{value(r.away,r.unit)}</b></div>{known&&total>0&&<div className="mi-track" aria-hidden="true"><span style={{width:home+'%'}}/><span style={{width:(100-home)+'%'}}/></div>}</div>}):<p className="mi-empty">Detailed statistics not supplied for this match.</p>}
 <p className="mi-caption">A dash means unavailable, not zero. Comparison bars use reported values only.</p></section>
}
