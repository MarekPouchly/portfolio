// Zelený render priamo z STL:  node nastroje/render.mjs diel.stl vystup.raw [otočenie] [výška] [náklon] [1 = rýchly náhľad]   (stupne)
// potom: python3 nastroje/zelena.py render vystup.raw ID      potrebuje: npm i -g three@0.128.0
import {chromium} from './pw.mjs';import fs from 'fs';import {execSync} from 'child_process';
const [,,stl,out,az='-35',el='28',ro='0',rych='']=process.argv;if(!out){console.error('node nastroje/render.mjs diel.stl vystup.raw [otočenie] [výška] [náklon]');process.exit(1)}
const B=fs.readFileSync(stl),n=B.length>84?B.readUInt32LE(80):0,V=[];
if(B.length==84+n*50)for(let i=0;i<n;i++)for(let k=0;k<9;k++)V.push(B.readFloatLE(84+i*50+12+k*4));else for(const m of B.toString().matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g))V.push(+m[1],+m[2],+m[3]);
if(!V.length){console.error('V súbore nie je žiadny model');process.exit(1)}
// normály: oblé plochy hladké, hrany nad 35° ostré
const F=V.length/9,fn=[],M=new Map,key=i=>V.slice(i,i+3).map(v=>v.toFixed(3)).join();for(let f=0;f<F;f++){const o=f*9,a=[0,1,2].map(k=>V[o+3+k]-V[o+k]),b=[0,1,2].map(k=>V[o+6+k]-V[o+k]);fn.push([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);for(let k=0;k<3;k++){const q=key(o+k*3);M.has(q)?M.get(q).push(f):M.set(q,[f])}}
const len=v=>Math.hypot(...v)||1,N=[],un=fn.map(v=>v.map(q=>q/len(v))),dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// rovné plochy ostanú rovné: váha normály = obsah celej rovnej plochy, nie jedného trojuholníka
const pr=fn.map((_,i)=>i),kor=i=>{while(pr[i]!=i)i=pr[i]=pr[pr[i]];return i};for(const l of M.values())for(let i=1;i<l.length;i++)for(let j=0;j<i;j++)if(dt(un[l[i]],un[l[j]])>.99995)pr[kor(l[i])]=kor(l[j]);
const ob=new Float64Array(F);fn.forEach((v,i)=>{ob[kor(i)]+=len(v)});
for(let f=0;f<F;f++)for(let k=0;k<3;k++){const s=[0,0,0],a=un[f];for(const j of M.get(key(f*9+k*3))){const b=un[j],q=ob[kor(j)];if(dt(a,b)>.82)for(let d=0;d<3;d++)s[d]+=b[d]*q}const l=len(s);N.push(s[0]/l,s[1]/l,s[2]/l)}
let t;for(const d of[()=>execSync('npm root -g').toString().trim()+'/three/build/three.min.js'])try{t=fs.readFileSync(d(),'utf8');break}catch{}
if(!t){console.error('Chýba three: npm i -g three@0.128.0');process.exit(1)}
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('pageerror',e=>console.log('CHYBA',e.message));await p.setContent('<body></body>');await p.addScriptTag({content:t});
const f32=a=>Buffer.from(new Float32Array(a).buffer).toString('base64');
const u=await p.evaluate(([P,N,az,el,ro,rych])=>{const T=THREE,W=2400,H=1600,d=s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(W,H);r.setClearColor(0,0);r.toneMapping=T.NoToneMapping;r.outputEncoding=T.LinearEncoding;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(d(P),3));q.setAttribute('normal',new T.BufferAttribute(d(N),3));const lam=new T.MeshLambertMaterial({color:0xffffff,side:2}),ph=new T.MeshPhongMaterial({color:0,specular:0xffffff,shininess:26,side:2}),o=new T.Mesh(q,lam),s=new T.Scene();o.castShadow=o.receiveShadow=true;s.add(o);
const bx=new T.Box3().setFromObject(o),ce=bx.getCenter(new T.Vector3()),R=bx.getSize(new T.Vector3()).length()/2,A=az*Math.PI/180,E=el*Math.PI/180;
// STL z CADu má os Z hore
const cm=new T.PerspectiveCamera(30,W/H,R*.05,R*40);cm.up.set(0,0,1);cm.position.copy(ce).add(new T.Vector3(Math.sin(A)*Math.cos(E),-Math.cos(A)*Math.cos(E),Math.sin(E)).multiplyScalar(R/Math.sin(15*Math.PI/180)*1.03));cm.lookAt(ce);cm.rotateZ(ro*Math.PI/180);cm.updateMatrixWorld();const rot=new T.Matrix4().extractRotation(cm.matrixWorld);
const l=new T.DirectionalLight(0xffffff,1);l.castShadow=true;l.shadow.mapSize.set(3072,3072);Object.assign(l.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:R*.5,far:R*5});l.shadow.bias=-.0012;l.shadow.normalBias=R*.0022;l.shadow.radius=2;l.target.position.copy(ce);s.add(l,l.target);
const G=r.getContext(),px=new Uint8Array(W*H*4),add=(v,Z,w)=>{l.position.copy(ce).addScaledVector(new T.Vector3(...v).normalize().applyMatrix4(rot),R*2.5);r.render(s,cm);G.readPixels(0,0,W,H,G.RGBA,G.UNSIGNED_BYTE,px);for(let i=0,j=0;i<px.length;i+=4,j++)Z[j]+=px[i]*w};
const ao=new Float32Array(W*H),key=new Float32Array(W*H),sp=new Float32Array(W*H),n=+rych?20:220;for(let i=0;i<n;i++){const y=1-1.25*(i+.5)/n,q=Math.sqrt(1-y*y),a=i*2.39996;add([q*Math.cos(a),q*Math.sin(a)*.95+.12,y],ao,1/n)}
const m=+rych?6:72;for(let i=0;i<m;i++){const q=.17*Math.sqrt((i+.5)/m),a=i*2.39996;add([-.62+q*Math.cos(a),.8+q*Math.sin(a),.62],key,1/m)}o.material=ph;for(const v of[[-.7,.75,.5],[-.45,.95,.35],[.8,.45,.45]])add(v,sp,1/3);
const z=new Uint8Array(W*H*4);for(let j=0;j<W*H;j++){const y=H-1-(j/W|0),q=y*W+j%W;z[j*4]=Math.min(255,ao[q]);z[j*4+1]=Math.min(255,key[q]);z[j*4+2]=Math.min(255,sp[q]);z[j*4+3]=px[q*4+3]}let c='';for(let i=0;i<z.length;i+=32768)c+=String.fromCharCode.apply(null,z.subarray(i,i+32768));return btoa(c)},[f32(V),f32(N),+az,+el,+ro,rych]);
fs.writeFileSync(out,Buffer.from(u,'base64'));console.log(out,F,'trojuholníkov');await b.close();
