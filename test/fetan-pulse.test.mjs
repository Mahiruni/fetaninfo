import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPulse} from '../src/pulse-core.mjs';
const now=Date.parse('2026-12-09T20:01:00Z');
const match={id:'football-data:1',home:{name:'A',score:0},away:{name:'B',score:0},status:'scheduled',redCards:[]};
const before={date:'2026-12-09',fetchedAt:new Date(now-60000).toISOString(),matches:[match]};
const after={...before,fetchedAt:new Date(now).toISOString(),matches:[{...match,status:'live',home:{name:'A',score:1},redCards:[{side:'away',minute:10,playerId:1,detail:'RED',player:'Player'}]}]};
test('Pulse detects only fresh reported transitions',()=>{assert.deepEqual(detectPulse(before,after,now).map(x=>x.type),['kickoff','goal','red_card']);assert.deepEqual(detectPulse(null,after,now),[]);assert.deepEqual(detectPulse(before,{...after,delayed:true},now),[]);assert.deepEqual(detectPulse(before,{...after,stale:true},now),[]);assert.deepEqual(detectPulse(after,after,now),[])});
test('Pulse does not announce score corrections or old data',()=>{assert.deepEqual(detectPulse(after,{...after,fetchedAt:new Date(now+60000).toISOString(),matches:[{...match,status:'live'}]},now+60000),[]);assert.deepEqual(detectPulse(before,after,now+180000),[])});
