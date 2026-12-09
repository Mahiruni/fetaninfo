'use strict';
const {createHash}=require('node:crypto');
// Shared rolling quota and refresh lock, compatible with transaction poolers.
// The DB role must have server-side access to the migration tables.
function createSharedStore(pool,token){
 const scope=createHash('sha256').update('football-data.org:'+token).digest('hex');
 const read=async(client,date)=>{
  const {rows}=await client.query('SELECT payload,extract(epoch FROM fetched_at)*1000 AS fetched_ms,extract(epoch FROM (clock_timestamp()-fetched_at))*1000 AS age_ms FROM public.fetan_intelligence_cache WHERE scope=$1 AND match_day=$2',[scope,date]);
  const r=rows[0];return r?{matches:r.payload,fetchedAt:Number(r.fetched_ms),age:Number(r.age_ms)}:null;
 };
 const result=(entry,stale)=>({matches:entry.matches,fetchedAt:entry.fetchedAt,stale});
 const unavailable=()=>Object.assign(new Error('Shared feed temporarily unavailable'),{status:503});
 async function refresh(date,ttl,staleLimit,load){
  const cached=await read(pool,date);
  if(cached&&cached.age<ttl)return result(cached,false);
  const fallback=entry=>{if(entry&&entry.age<=staleLimit)return result(entry,true);throw unavailable()};
  const client=await pool.connect();
  let open=false,old=cached;
  try{
   await client.query('BEGIN');open=true;
   await client.query("SET LOCAL statement_timeout = '4000ms'");
   await client.query("SET LOCAL idle_in_transaction_session_timeout = '15000ms'");
   const lock=await client.query("SELECT pg_try_advisory_xact_lock(hashtextextended($1,0)) AS acquired",['fetan-intelligence:'+scope]);
   if(!lock.rows[0].acquired){await client.query('ROLLBACK');open=false;return fallback(cached)}
   old=await read(client,date);
   if(old&&old.age<ttl){await client.query('COMMIT');open=false;return result(old,false)}
   await client.query("INSERT INTO public.fetan_intelligence_budget(scope) VALUES($1) ON CONFLICT DO NOTHING",[scope]);
   const permit=await client.query(`UPDATE public.fetan_intelligence_budget SET requests=ARRAY(SELECT t FROM unnest(requests) AS t WHERE t>clock_timestamp()-interval '60 seconds')||ARRAY[clock_timestamp()] WHERE scope=$1 AND blocked_until<=clock_timestamp() AND (SELECT count(*) FROM unnest(requests) AS t WHERE t>clock_timestamp()-interval '60 seconds')<8 RETURNING scope`,[scope]);
   if(!permit.rowCount){await client.query('COMMIT');open=false;return fallback(old)}
   let matches;
   try{matches=await load()}catch(err){
    if(err.status===429)await client.query("UPDATE public.fetan_intelligence_budget SET blocked_until=clock_timestamp()+interval '60 seconds' WHERE scope=$1",[scope]);
    await client.query('COMMIT');open=false;return fallback(old);
   }
   const saved=await client.query(`INSERT INTO public.fetan_intelligence_cache(scope,match_day,payload) VALUES($1,$2,$3::jsonb) ON CONFLICT(scope,match_day) DO UPDATE SET payload=EXCLUDED.payload,fetched_at=clock_timestamp() RETURNING extract(epoch FROM fetched_at)*1000 AS fetched_ms`,[scope,date,JSON.stringify(matches)]);
   await client.query("DELETE FROM public.fetan_intelligence_cache WHERE scope=$1 AND fetched_at<clock_timestamp()-interval '1 hour'",[scope]);
   await client.query('COMMIT');open=false;
   return {matches,fetchedAt:Number(saved.rows[0].fetched_ms),stale:false};
  }catch(err){if(open){try{await client.query('ROLLBACK')}catch{}}throw unavailable()}
  finally{client.release()}
 }
 return {refresh};
}
module.exports={createSharedStore};
