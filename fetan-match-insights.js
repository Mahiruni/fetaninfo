'use strict';
const fields=[['ball_possession','Possession','%'],['shots','Shots',''],['shots_on_goal','Shots on target',''],['shots_off_goal','Shots off target',''],['corner_kicks','Corners',''],['fouls','Fouls',''],['offsides','Offsides',''],['saves','Saves',''],['yellow_cards','Yellow cards',''],['red_cards','Red cards','']];
const name=p=>typeof p?.name==='string'&&p.name.trim()?p.name.trim().slice(0,160):null;
const playerId=p=>Number.isSafeInteger(p?.id)&&p.id>0?p.id:null;
const int=(n,max=10000)=>Number.isInteger(n)&&n>=0&&n<=max?n:null;
function normalizeInsights(m){
 const timeline=[];
 const side=e=>e.team?.id!=null&&e.team.id===m.homeTeam?.id?'home':e.team?.id!=null&&e.team.id===m.awayTeam?.id?'away':null;
 const add=(key,type,mapper)=>{
  if(!Array.isArray(m[key]))return;
  for(const e of m[key].slice(0,200)){
   if(!e||typeof e!=='object')continue;
   const minute=int(e.minute,150),team=side(e);
   if(minute===null||!team)continue;
   const detail=mapper(e);
   if(!detail)continue;
   timeline.push({type,minute,added:int(e.injuryTime,60),side:team,...detail});
  }
 };
 add('goals','goal',e=>({player:name(e.scorer),playerId:playerId(e.scorer),assist:name(e.assist),assistId:playerId(e.assist),detail:['REGULAR','OWN','PENALTY'].includes(e.type)?e.type:null,score:{home:int(e.score?.home),away:int(e.score?.away)}}));
 add('bookings','card',e=>['YELLOW','YELLOW_RED','RED'].includes(e.card)?{player:name(e.player),playerId:playerId(e.player),detail:e.card}:null);
 add('substitutions','substitution',e=>({player:name(e.playerIn),playerId:playerId(e.playerIn),playerOut:name(e.playerOut),playerOutId:playerId(e.playerOut)}));
 timeline.sort((a,b)=>a.minute-b.minute||(a.added||0)-(b.added||0));
 const statistics=fields.map(([key,label,unit])=>({key,label,unit,home:int(m.homeTeam?.statistics?.[key],unit==='%'?100:10000),away:int(m.awayTeam?.statistics?.[key],unit==='%'?100:10000)})).filter(r=>r.home!==null||r.away!==null);
 return {timeline,statistics};
}
module.exports={normalizeInsights};
