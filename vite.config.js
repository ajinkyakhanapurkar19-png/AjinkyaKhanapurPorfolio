import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
 root:'app', base:'./', publicDir:'../public',
 build:{ outDir:'../dist', emptyOutDir:true, assetsDir:'bundles', target:'es2022', sourcemap:false,
  rollupOptions:{input:{portfolio:resolve(import.meta.dirname,'app/index.html'),pristineForestsCase:resolve(import.meta.dirname,'app/pristine-forests-case-study.html'),gscCase:resolve(import.meta.dirname,'app/gsc-case-study.html'),artistStudioCase:resolve(import.meta.dirname,'app/artist-studio-case-study.html'),chatPfCase:resolve(import.meta.dirname,'app/chat-pf-case-study.html'),officeWebsites:resolve(import.meta.dirname,'app/office-os-websites.html')}} },
 server:{fs:{allow:['..']}}
});
