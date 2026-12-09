import { httpServerHandler } from "cloudflare:node";
import app from "../bootstrap.js";
app.listen(3000);
const handler=httpServerHandler({port:3000});
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.pathname==="/api/cloudflare-health")return Response.json({platform:"cloudflare-workers",stage:"staging",databaseConfigured:!!env.DATABASE_URL},{headers:{"Cache-Control":"no-store"}});
  return handler.fetch(request,env,ctx);
 }
};
