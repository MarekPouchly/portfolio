// nájde Playwright, nech je nainštalovaný kdekoľvek
import {createRequire} from 'module';import {execSync} from 'child_process';
const r=createRequire(import.meta.url);let p;for(const d of['playwright',()=>execSync('npm root -g').toString().trim()+'/playwright'])try{p=r(typeof d=='string'?d:d());break}catch{}
if(!p){console.error('Chýba Playwright: npm i -g playwright && npx playwright install chromium');process.exit(1)}
export const chromium=p.chromium;
