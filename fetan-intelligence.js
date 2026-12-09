'use strict';
// Provider-neutral scoreboard. Only enable feeds whose terms permit your use.
const {normalizeSquad}=require('./fetan-tactical');
const {normalizeInsights}=require('./fetan-match-insights');
const DAY=86400000;
const STATUS={SCHEDULED:'scheduled',TIMED:'scheduled',IN_PLAY:'live',PAUSED:'halftime',FINISHED:'finished',POSTPONED:'postponed',SUSPENDED:'suspended',CANCELLED:'cancelled',AWARDED:'awarded'};
function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
function normalize(m){
 if(!m||!Number.isSafeInteger(m.id)||!m.homeTeam?.name||!m.awayTeam?.name||!m.competition?.name||!Number.isFinite(Date.parse(m.utcDate)))return null;
 const score=m.score?.fullTime||{};
 const clean=n=>Number.isSafeInteger(n)&&n>=0?n:null;
 return {id:'football-data:'+m.id,competition:{code:m.competition.code||null,name:m.competition.name},kickoffAt:new Date(m.utcDate).toISOString(),status:STATUS[m.status]||'unknown',home:{name:m.homeTeam.name,score:clean(score.home)},away:{name:m.awayTeam.name,score:clean(score.away)},providerUpdatedAt:m.lastUpdated||null,source:'football-data.org',insights:normalizeInsights(m),tactical:{home:normalizeSquad(m.homeTeam),away:normalizeSquad(m.awayTeam)},matchday:Number.isSafeInteger(m.matchday)?m.matchday:null,stage:typeof m.stage==='string'?m.stage:null,venue:typeof m.venue==='string'?m.venue:null,halfTime:{home:clean(m.score?.halfTime?.home),away:clean(m.score?.halfTime?.away)},referees:Array.isArray(m.referees)?m.referees.filter(r=>typeof r?.name==='string').map(r=>({name:r.name,role:typeof r.type==='string'?r.type:null})):[]};
}
function createEngine({fetcher=globalThis.fetch,clock=Date.now,token='',enabled=false,live=false,lineups=false,events=false,sharedStore=null}={}){
 const cache=new Map(),pending=new Map();let calls=[],blockedUntil=0;
 const ttl=live?60000:300000, staleLimit=3600000;
 async function loadDay(date){
    const next=new Date(Date.parse(date)+DAY).toISOString().slice(0,10);
    const url=new URL('https://api.football-data.org/v4/matches');
    url.searchParams.set('dateFrom',date);url.searchParams.set('dateTo',next);
    const response=await fetcher(url,{headers:{'X-Auth-Token':token,...(lineups?{'X-Unfold-Lineups':'true'}:{}),...(events?{'X-Unfold-Goals':'true','X-Unfold-Bookings':'true','X-Unfold-Subs':'true'}:{})},signal:AbortSignal.timeout(8000),redirect:'error'});
    if(response.status===429){throw Object.assign(new Error('Provider throttled'),{status:429});}
    if(!response.ok)throw new Error('Provider unavailable');
    const body=await response.json();
    if(!Array.isArray(body.matches))throw new Error('Invalid provider payload');
    const matches=body.matches.map(normalize).filter(m=>m&&m.kickoffAt.slice(0,10)===date).sort((a,b)=>a.kickoffAt.localeCompare(b.kickoffAt));
    return matches;
 }
 async function fetchDay(date){
  if(!validDate(date))throw Object.assign(new Error('Invalid date'),{status:400});
  const now=clock(),today=new Date(now).toISOString().slice(0,10);
  if(Math.abs(Date.parse(date)-Date.parse(today))>7*DAY)throw Object.assign(new Error('Date outside supported 15-day window'),{status:400});
  if(!enabled||!token)throw Object.assign(new Error('Authorized feed not configured'),{status:503});
  if(sharedStore){
   if(pending.has(date))return pending.get(date);
   const job=sharedStore.refresh(date,ttl,staleLimit,()=>loadDay(date));
   pending.set(date,job);
   try{return await job}finally{pending.delete(date)}
  }
  const old=cache.get(date);
  if(old&&now-old.fetchedAt<ttl)return {...old,stale:false};
  if(pending.has(date))return pending.get(date);
  const job=(async()=>{
   try{
    calls=calls.filter(t=>now-t<60000);
    if(now<blockedUntil||calls.length>=8)throw new Error('Provider request budget exhausted');
    calls.push(now);
    const matches=await loadDay(date);
    const entry={matches,fetchedAt:clock()};
    cache.set(date,entry);
    for(const [k,v] of cache)if(clock()-v.fetchedAt>staleLimit)cache.delete(k);
    while(cache.size>15)cache.delete(cache.keys().next().value);
    return {...entry,stale:false};
   }catch(e){
    if(e.status===429)blockedUntil=clock()+60000;
    if(old&&clock()-old.fetchedAt<=staleLimit)return {...old,stale:true};
    throw Object.assign(new Error('Verified football feed temporarily unavailable'),{status:503});
   }
  })();
  pending.set(date,job);
  try{return await job}finally{pending.delete(date)}
 }
 return {fetchDay,configured:!!(enabled&&token),live,cacheScope:sharedStore?'postgresql':'process'};
}
module.exports={createEngine,normalize,validDate};
