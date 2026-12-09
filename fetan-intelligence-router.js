'use strict';
const express=require('express');
const {createEngine}=require('./fetan-intelligence');
const {buildPlayerProfiles}=require('./fetan-player-intelligence');
const router=express.Router();
const token=process.env.FOOTBALL_DATA_TOKEN||'';
const sharedRequested=process.env.FETAN_SHARED_CACHE==='true';
const sharedStore=sharedRequested&&process.env.DATABASE_URL?require('./fetan-shared-cache').createSharedStore(new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:3000}),token):null;
const enabled=process.env.FETAN_AUTHORIZED_FEED==='true'&&(!sharedRequested||!!sharedStore)&&(process.env.NODE_ENV!=='production'||!!sharedStore);
const engine=createEngine({token,enabled,events:process.env.FETAN_EVENTS_ENTITLEMENT==='true',lineups:process.env.FETAN_LINEUP_ENTITLEMENT==='true',live:process.env.FETAN_LIVE_ENTITLEMENT==='true',sharedStore});
router.get('/status',(_req,res)=>res.json({engine:'FETAN Intelligence',configured:engine.configured,liveEntitlement:engine.configured&&engine.live,source:'football-data.org',cacheScope:engine.cacheScope,coverage:'provider entitlement',attribution:'Football data provided by football-data.org'}));
router.get('/matches',async(req,res)=>{
 try{
  const date=req.query.date??new Date().toISOString().slice(0,10),competition=req.query.competition;
  if(competition!==undefined&&(typeof competition!=='string'||!/^[A-Z0-9]{1,12}$/.test(competition)))return res.status(400).json({error:'Invalid competition code'});
  const entry=await engine.fetchDay(date);
  res.set('Cache-Control',entry.stale?'no-store':'public, max-age=15, s-maxage=15');
  res.json({date,timezone:'UTC',source:'football-data.org',attribution:'Football data provided by football-data.org',fetchedAt:new Date(entry.fetchedAt).toISOString(),stale:entry.stale,delayed:!engine.live,matches:entry.matches.filter(m=>!competition||m.competition.code===competition).map(({tactical,insights,...summary})=>({...summary,redCards:process.env.FETAN_EVENTS_ENTITLEMENT==='true'&&Array.isArray(insights?.timeline)?insights.timeline.filter(e=>e.type==='card'&&['RED','YELLOW_RED'].includes(e.detail)):null}))});
 }catch(e){res.set('Cache-Control','no-store');res.status(e.status||503).json({error:e.status===400?e.message:'Football feed unavailable',source:'football-data.org'});}
});
router.get('/matches/:id',async(req,res)=>{
 try{
  if(!/^football-data:[1-9][0-9]{0,14}$/.test(req.params.id))return res.status(400).json({error:'Invalid match identifier'});
  const date=req.query.date;
  const entry=await engine.fetchDay(date);
  const match=entry.matches.find(m=>m.id===req.params.id);
  if(!match){res.set('Cache-Control','no-store');return res.status(404).json({error:'Match not returned by this feed for the selected date'});}
  res.set('Cache-Control',entry.stale?'no-store':'public, max-age=15, s-maxage=15');
  const players=buildPlayerProfiles(match);
  res.json({match:{...match,players},date,fetchedAt:new Date(entry.fetchedAt).toISOString(),stale:entry.stale,delayed:!engine.live,source:'football-data.org',coverage:{timeline:!!match.insights?.timeline?.length,lineups:!!(match.tactical?.home?.lineup?.length||match.tactical?.away?.lineup?.length),statistics:!!match.insights?.statistics?.length,players:players.length>0,ratings:false}});
 }catch(e){res.set('Cache-Control','no-store');res.status(e.status||503).json({error:e.status===400?e.message:'Football feed unavailable'});}
});
module.exports=router;
