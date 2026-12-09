import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(async()=>{
 const edge=process.env.FETAN_CLOUDFLARE==='1';
 const plugins=[react()];
 if(edge){const {cloudflare}=await import('@cloudflare/vite-plugin');plugins.push(cloudflare())}
 return {plugins,server:{port:5173,...(edge?{}:{proxy:{'/api':'http://localhost:5000'}})},build:{outDir:'dist',sourcemap:false}};
});
