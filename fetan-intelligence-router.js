'use strict';
const express=require('express');
const {createEngine}=require('./fetan-intelligence');
const router=express.Router();
const engine=createEngine({token:process.env.FOOTBALL_DATA_TOKEN||'',enabled:process.env.FETAN_AUTHORIZED_FEED==='true',live:process.env.FETAN_LIVE_ENTITLEMENT==='true'});
router.get('/status',(_req,res)=>res.json({engine:'FETAN Intelligence',configured:engine.configured,liveEntitlement:engine.configured&&engine.live,source:'football-data.org',cacheScope:'process',coverage:'provider entitlement',attribution:'Football data provided by football-data.org'}));
router.get('/matches',async(req,res)=>{
 try{
  const date=req.query.date??new Date().toISOString().slice(0,10),competition=req.query.competition;
  if(competition!==undefined&&(typeof competition!=='string'||!/^[A-Z0-9]{1,12}$/.test(competition)))return res.status(400).json({error:'Invalid competition code'});
  const entry=await engine.fetchDay(date);
  res.set('Cache-Control','public, max-age=30');
  res.json({date,timezone:'UTC',source:'football-data.org',attribution:'Football data provided by football-data.org',fetchedAt:new Date(entry.fetchedAt).toISOString(),stale:entry.stale,delayed:!engine.live,matches:entry.matches.filter(m=>!competition||m.competition.code===competition)});
 }catch(e){res.set('Cache-Control','no-store');res.status(e.status||503).json({error:e.status===400?e.message:'Football feed unavailable',source:'football-data.org'});}
});
module.exports=router;
