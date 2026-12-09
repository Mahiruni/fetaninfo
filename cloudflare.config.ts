import { bindings, defineConfig } from "cf/config";
export default defineConfig({
 accountId:"37e54394b554f4b7a9f03b7e2b0672f4",
 worker:{
  name:"fetan-staging",entrypoint:"./cloudflare/entry.mjs",compatibilityDate:"2026-12-09",
  compatibilityFlags:["nodejs_compat"],workersDev:true,
  assets:{notFoundHandling:"single-page-application",runWorkerFirst:["/api","/api/*"]},
  env:{NODE_ENV:bindings.text("production")}
 }
});
