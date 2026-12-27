import http from 'http';import fs from 'fs';
const typ={html:'text/html',png:'image/png',jpg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',js:'text/javascript',wasm:'application/wasm'};
// env: okraje iPhonu [dole, hore], ktoré Chromium sám nevie napodobniť
export const server=(dir,env,chyba=()=>{})=>http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u.endsWith('/'))u+='index.html';const f=dir+u;if(!fs.existsSync(f)){chyba('404 '+u);r.writeHead(404);return r.end()}let b=fs.readFileSync(f);if(f.endsWith('html'))b=b.toString().replaceAll('env(safe-area-inset-bottom)',env[0]+'px').replaceAll('env(safe-area-inset-top)',env[1]+'px');r.writeHead(200,{'content-type':typ[f.split('.').pop()]||'text/plain'});r.end(b)}).listen(0);
