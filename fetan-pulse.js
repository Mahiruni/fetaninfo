'use strict';
// Only compare fresh, live-entitled snapshots. Do not generate alerts from initial or delayed data.
function detectPulse(previous,current,now=Date.now()){
 if(!previous||!current||previous.date!==current.date||previous.delayed||current.delayed||previous.stale||current.stale)return [];
 const before=Date.parse(previous.fetchedAt),after=Date.parse(current.fetchedAt);
 if(!Number.isFinite(before)||!Number.isFinite(after)||after<=before||now-after>120000||after-before>600000||after>now+10000)return [];
 const old=new Map((previous.matches||[]).map(m=>[m.id,m])),alerts=[];
 for(const m of current.matches||[]){
  const p=old.get(m.id);if(!p)continue;
  const title=m.home.name+' vs '+m.away.name, url='/global-scores/match/'+encodeURIComponent(m.id)+'?date='+encodeURIComponent(current.date);
  const add=(type,body,suffix)=>alerts.push({type,title,body,url,matchId:m.id,teams:[m.home.name,m.away.name],tag:m.id+':'+type+':'+suffix});
  if(p.status==='scheduled'&&m.status==='live')add('kickoff','Kickoff reported','start');
  if(['live','halftime','finished'].includes(m.status)&&[p.home.score,p.away.score,m.home.score,m.away.score].every(Number.isInteger)&&m.home.score>=p.home.score&&m.away.score>=p.away.score&&(m.home.score>p.home.score||m.away.score>p.away.score))add('goal','Score update: '+m.home.score+' – '+m.away.score,m.home.score+'-'+m.away.score);
  if(['live','halftime'].includes(p.status)&&m.status==='finished')add('full_time','Full-time: '+(m.home.score??'—')+' – '+(m.away.score??'—'),'end');
  // A red card is announced only when the provider reports a newly observed explicit event.
  const sig=e=>[e.side,e.minute,e.added??0,e.playerId??e.player??'',e.detail].join(':');
  if(Array.isArray(p.redCards)&&Array.isArray(m.redCards)){
   const seen=new Set(p.redCards.map(sig));for(const e of m.redCards){const key=sig(e);if(seen.has(key))continue;seen.add(key);add('red_card','Red card reported: '+(e.player||m[e.side]?.name||'Player'),key)}
  }
 }
 return alerts;
}
module.exports={detectPulse};
