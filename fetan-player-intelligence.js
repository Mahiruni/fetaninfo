'use strict';
// Match-specific evidence only. Counts are observed events, not complete career or season totals.
function buildPlayerProfiles(match){
 const profiles=new Map();
 const events=match.insights?.timeline||[];
 const add=(id,side,name)=>{
  if(!Number.isSafeInteger(id)||id<=0||!['home','away'].includes(side)||typeof name!=='string'||!name.trim())return null;
  const key=side+':'+id;
  if(!profiles.has(key))profiles.set(key,{id,side,name:name.trim(),position:null,shirtNumber:null,squadStatus:null,reported:{goals:0,assists:0,ownGoals:0,yellowCards:0,redCards:0},events:[]});
  return profiles.get(key);
 };
 for(const side of ['home','away']){
  const squad=match.tactical?.[side];
  for(const [status,list] of [['starter',squad?.lineup],['substitute',squad?.bench]]){
   for(const p of list||[]){
    const profile=add(p.id,side,p.name);
    if(!profile)continue;
    if(profile.squadStatus==='starter'&&status==='substitute')continue;
    Object.assign(profile,{position:p.position??null,shirtNumber:p.shirtNumber??null,squadStatus:status});
   }
  }
 }
 const seen=new Set();
 for(const e of events){
  // Exact duplicates in a feed snapshot must not inflate observed totals.
  const signature=JSON.stringify([e.type,e.minute,e.added,e.side,e.detail,e.playerId,e.assistId,e.playerOutId,e.score]);
  if(seen.has(signature))continue;
  seen.add(signature);
  const p=add(e.playerId,e.side,e.player);
  const record=(profile,type)=>profile?.events.push({type,minute:e.minute,added:e.added??null,detail:e.detail??null});
  if(e.type==='goal'){
   // Own-goal team IDs can identify the beneficiary, not the scorer's team.
   // Do not attach own goals to a squad without independently matching the ID.
   if(e.detail==='OWN'){
    if(p&&!p.squadStatus)profiles.delete(e.side+':'+e.playerId);
    const other=profiles.get((e.side==='home'?'away':'home')+':'+e.playerId);
    const actual=other?.squadStatus?other:p?.squadStatus?p:null;
    if(actual){actual.reported.ownGoals++;record(actual,'ownGoal')}
    continue;
   }
   if(p&&['REGULAR','PENALTY'].includes(e.detail)){p.reported.goals++;record(p,'goal')}
   if(e.detail==='REGULAR'&&e.assistId!==e.playerId){const assist=add(e.assistId,e.side,e.assist);if(assist){assist.reported.assists++;record(assist,'assist')}}
  }else if(e.type==='card'){
   if(p){if(e.detail==='YELLOW'||e.detail==='YELLOW_RED')p.reported.yellowCards++;if(e.detail==='RED'||e.detail==='YELLOW_RED')p.reported.redCards++;record(p,'card')}
  }else if(e.type==='substitution'){
   record(p,'subOn');record(add(e.playerOutId,e.side,e.playerOut),'subOff');
  }
 }
 return [...profiles.values()].sort((a,b)=>a.side.localeCompare(b.side)||Number(b.squadStatus==='starter')-Number(a.squadStatus==='starter')||a.name.localeCompare(b.name));
}
module.exports={buildPlayerProfiles};
