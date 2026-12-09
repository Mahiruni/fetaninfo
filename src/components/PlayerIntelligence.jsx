import {useState} from 'react';
import {Search,UserRound,ChevronRight,ArrowLeft} from 'lucide-react';
import './PlayerIntelligence.css';
const metrics=[['goals','Goals'],['assists','Assists'],['yellowCards','Yellow cards'],['redCards','Red cards'],['ownGoals','Own goals']];
const eventLabels={goal:'Goal',assist:'Assist',card:'Booking',subOn:'Substituted on',subOff:'Substituted off',ownGoal:'Own goal'};
export default function PlayerIntelligence({match}){
 const [side,setSide]=useState('all'),[query,setQuery]=useState(''),[selected,setSelected]=useState(null);
 const players=match.players||[];
 const profile=players.find(p=>p.side+':'+p.id===selected);
 const list=players.filter(p=>(side==='all'||side===p.side)&&p.name.toLowerCase().includes(query.trim().toLowerCase()));
 const avatar=p=><span className="pi-avatar">{p.shirtNumber??p.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>;
 return <section className="im-panel pi-panel"><h3><UserRound size={19}/> Player Intelligence</h3>
 {profile?<><button type="button" className="pi-back" onClick={()=>setSelected(null)}><ArrowLeft size={16}/> All players</button><div className="pi-profile">{avatar(profile)}<div><h2>{profile.name}</h2><p>{match[profile.side].name} · {profile.position||'Position not supplied'}</p><small>{profile.squadStatus==='starter'?'Starting XI':profile.squadStatus==='substitute'?'Named substitute':'Reported in match events'}</small></div></div><h4>Observed match contributions</h4><div className="pi-metrics">{metrics.map(([key,label])=><div key={key}><strong>{profile.reported?.[key]??'—'}</strong><span>{label}</span></div>)}</div><p className="pi-note">Counts reflect reported events in this match snapshot only. A zero does not establish that the full event feed is complete.</p><h4>Player timeline</h4>{profile.events?.length?<ol className="pi-events">{profile.events.map((e,i)=><li key={i}><b>{e.minute}{e.added?'+'+e.added:''}′</b><span>{eventLabels[e.type]||'Event'}{e.type==='card'&&e.detail?' · '+e.detail.replaceAll('_',' '):''}</span></li>)}</ol>:<p className="pi-note">No attributed events supplied.</p>}<div className="pi-availability"><b>Career statistics & ratings</b><p>Season totals, minutes played, appearances and individual ratings require an additional authorized player-data feed.</p></div></>:<>
 <label className="pi-search"><Search size={17}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search players" aria-label="Search match players"/></label>
 <div className="pi-filters">{[['all','All players'],['home',match.home.name],['away',match.away.name]].map(([k,label])=><button key={k} type="button" aria-pressed={side===k} onClick={()=>setSide(k)}>{label}</button>)}</div>
 <p className="pi-note">Players reported in lineups, substitutions or match events. Select a player to explore their match contributions.</p>
 {list.length?<ul className="pi-list">{list.map(p=><li key={p.side+':'+p.id}><button type="button" onClick={()=>setSelected(p.side+':'+p.id)}>{avatar(p)}<span><strong>{p.name}</strong><small>{match[p.side].name} · {p.position||'Position unavailable'}</small></span><ChevronRight size={17}/></button></li>)}</ul>:<p className="pi-note">{players.length?'No matching players.':'Player data is not available for this match.'}</p>}</>}
 </section>
}
