import { useState } from 'react';
import { Shirt } from 'lucide-react';
import './TacticalVision.css';
export default function TacticalVision({match}){
 const [side,setSide]=useState('home');
 const squad=match.tactical?.[side];
 const formation=squad?.formation;
 const rows=formation?.split('-').map(Number)||[];
 const Player=({p})=><li><span className="tv-number">{p.shirtNumber??'—'}</span><div><strong>{p.name}</strong><small>{p.position||'Position not supplied'}</small></div></li>;
 return <section className="im-panel tv-panel"><h3><Shirt size={18}/> Tactical Vision</h3>
 <div className="tv-teams">{['home','away'].map(k=><button type="button" key={k} aria-pressed={side===k} onClick={()=>setSide(k)}>{match[k].name}</button>)}</div>
 {formation&&<><div className="tv-pitch" role="img" aria-label={'Reported '+formation+' formation, schematic positions only'}><div className="tv-mid"/><div className="tv-circle"/><div className="tv-goal top"/><div className="tv-goal bottom"/><div className="tv-rows">{[...rows].reverse().concat(1).map((count,i)=><div className="tv-row" key={i}>{Array.from({length:count},(_,j)=><span key={j} className="tv-dot"/>)}</div>)}</div></div><p className="tv-caption">{formation} · formation schematic, not exact player positions</p></>}
 <div className="tv-lists"><div><h4>Starting XI</h4>{squad?.lineup?.length?<ul>{squad.lineup.map(p=><Player key={p.id} p={p}/>)}</ul>:<p>Starting lineup not supplied by the provider.</p>}</div><div><h4>Substitutes</h4>{squad?.bench?.length?<ul>{squad.bench.map(p=><Player key={p.id} p={p}/>)}</ul>:<p>Substitutes not supplied by the provider.</p>}</div></div></section>
}
