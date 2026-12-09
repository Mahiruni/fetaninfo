const ORIGIN="https://fetan-blond.vercel.app";
export default {async fetch(request){
 const url=new URL(request.url);
 const noStore={"Cache-Control":"no-store"};
 if(url.pathname==="/api/cloudflare-health")return Response.json({platform:"cloudflare-workers",stage:"launch-recovery",applicationDeployed:false,temporaryReadOnlyOrigin:ORIGIN},{headers:noStore});
 if(!["GET","HEAD"].includes(request.method)||/^\/api\/(auth|me|push|internal)(\/|$)/.test(url.pathname))return Response.json({error:"Account features are unavailable during migration."},{status:503,headers:noStore});
 const upstream=new URL(ORIGIN);upstream.pathname=url.pathname;upstream.search=url.search;
 const headers=new Headers();
 for(const k of ["accept","accept-language","user-agent"])if(request.headers.has(k))headers.set(k,request.headers.get(k));
 try{
 const r=await fetch(upstream,{method:request.method,headers,redirect:"manual"});
 const out=new Headers(r.headers);out.delete("set-cookie");out.delete("content-length");
 out.set("Cache-Control","no-store");out.set("X-Fetan-Stage","temporary-read-only-recovery");
 if(r.status>=300&&r.status<400&&out.has("location")){const dest=new URL(out.get("location"),upstream);if(dest.origin!==ORIGIN)return new Response("FETAN migration: external redirect blocked.",{status:503,headers:noStore});dest.protocol=url.protocol;dest.host=url.host;out.set("location",dest.toString())}
 const response=new Response(r.body,{status:r.status,headers:out});
 if(request.method==="GET"&&r.ok&&out.get("content-type")?.includes("text/html"))return new HTMLRewriter().on("body",{element(e){e.prepend('<div role="status" style="background:#401a25;color:#fff;font:12px/1.4 system-ui;padding:10px 14px;text-align:center">FETAN preview · Temporary read-only recovery. Cloudflare 3.0 migration is not complete.</div>',{html:true})}}).transform(response);
 return response;
 }catch{return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>FETAN</title><body style="background:#111;color:#fff;font:18px system-ui;padding:24px"><h1>FETAN</h1><p>Football service temporarily unavailable. Close and reopen to retry.</p></body>',{status:200,headers:{"Content-Type":"text/html;charset=utf-8",...noStore}})}
}};
