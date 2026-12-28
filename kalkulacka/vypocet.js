// Pracovník na pozadí: model neopustí zariadenie, všetko sa počíta tu
importScripts('rez.js?3');const X=new Map(),P=new Map();let occt=null; // X: id dielu -> {T0, T, mem}; P: id súboru -> {celok, casti}
const krok=async(buf)=>{if(!occt){importScripts('lib/occt-import-js.js');occt=occtimportjs({locateFile:f=>'lib/'+f})}
 const r=(await occt).ReadStepFile(new Uint8Array(buf),{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:.0006,angularDeflection:.2});if(!r.success||!r.meshes.length)throw'step';let n=0;for(const m of r.meshes)n+=m.index.array.length;const t=new Float32Array(n*3);let o=0;for(const m of r.meshes){const p=m.attributes.position.array;for(const i of m.index.array){t[o++]=p[i*3];t[o++]=p[i*3+1];t[o++]=p[i*3+2]}}return t};
// hladké normály, ostré hrany ostanú ostré
const normaly=t=>{const n=t.length/9,F=new Float32Array(n*3),N=new Float32Array(t.length),M=new Map(),q=x=>Math.round(x*200);for(let i=0;i<n;i++){const o=i*9,ux=t[o+3]-t[o],uy=t[o+4]-t[o+1],uz=t[o+5]-t[o+2],wx=t[o+6]-t[o],wy=t[o+7]-t[o+1],wz=t[o+8]-t[o+2];F[i*3]=uy*wz-uz*wy;F[i*3+1]=uz*wx-ux*wz;F[i*3+2]=ux*wy-uy*wx}
 const vel=n<250000;if(vel)for(let i=0;i<n*3;i++){const o=i*3,k=q(t[o])+','+q(t[o+1])+','+q(t[o+2]);const l=M.get(k);l?l.push(i/3|0):M.set(k,[i/3|0])}
 for(let i=0;i<n*3;i++){const f=(i/3|0)*3,a=F[f],b=F[f+1],c=F[f+2],l=Math.hypot(a,b,c)||1;let x=a/l,y=b/l,z=c/l;if(vel){const o=i*3;let sx=0,sy=0,sz=0;for(const g of M.get(q(t[o])+','+q(t[o+1])+','+q(t[o+2]))){const A=F[g*3],B=F[g*3+1],C=F[g*3+2],L=Math.hypot(A,B,C)||1;if((A*a+B*b+C*c)/L/l>.82){sx+=A;sy+=B;sz+=C}}const L=Math.hypot(sx,sy,sz);if(L){x=sx/L;y=sy/L;z=sz/L}}N[i*3]=x;N[i*3+1]=y;N[i*3+2]=z}return N};
const poloz=(id,T0)=>{const I=REZ.info(T0);if(I.znamienko<0){for(let i=0;i<T0.length;i+=9)for(let k=0;k<3;k++){const x=T0[i+3+k];T0[i+3+k]=T0[i+6+k];T0[i+6+k]=x}}const K=REZ.natocenie(T0,[250,250],.2)[0],T=REZ.otoc(T0,K.m);X.set(id,{T0,T,mem:{}});const p=T.slice(),n=normaly(p);postMessage({typ:'model',id,poz:p,norm:n,rozmer:[K.X,K.Y,K.H],vojde:K.vojde,objem:I.objem,diery:I.diery,troj:I.troj},[p.buffer,n.buffer])};
// k: poradie dielu v súbore, -1 = celý súbor
const cast=d=>{const p=P.get(d.z),T0=(d.k<0?p.celok:p.casti[d.k]).slice();if(d.mier)for(let i=0;i<T0.length;i++)T0[i]*=d.mier;poloz(d.id,T0)};
onmessage=async e=>{const d=e.data;try{
 if(d.typ=='subor'){const T0=d.step?await krok(d.buf):REZ.stl(d.buf);if(T0.length<36||!T0.every(isFinite))throw'prazdny';const z=d.z??d.id,c=REZ.casti(T0);
  if(d.z!=null||c.length>1||c[0].ks>1)P.set(z,{celok:T0,casti:c.map(q=>q.t)});
  if(d.z!=null)cast(d);else if(P.has(z)){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<T0.length;i++){const a=i%3;if(T0[i]<lo[a])lo[a]=T0[i];if(T0[i]>hi[a])hi[a]=T0[i]}postMessage({typ:'casti',id:d.id,ks:c.map(q=>q.ks),cel:Math.max(...hi.map((x,a)=>x-lo[a]))})}else poloz(d.id,T0)}
 else if(d.typ=='cast')cast(d);
 else if(d.typ=='zmazs')P.delete(d.z);
 else if(d.typ=='zmaz')X.delete(d.id);
 else if(d.typ=='mierka'){const T0=X.get(d.id).T0;for(let i=0;i<T0.length;i++)T0[i]*=d.k;poloz(d.id,T0)}
 else if(d.typ=='rez'){const x=X.get(d.id);if(!x)return;const k=d.vrstva+'|'+d.steny,r=x.mem[k]||(x.mem[k]=REZ.rez(x.T,{vrstva:d.vrstva,steny:d.steny})),v=REZ.vyhodnot(r,d);postMessage({typ:'vysledok',id:d.id,rid:d.rid,r:{X:r.X,Y:r.Y,H:r.H,podPlocha:r.podPlocha},v:{gramy:v.gramy,gPodpor:v.gPodpor,cas:v.cas,chlad:v.chlad}})}
 }catch(x){postMessage({typ:'chyba',id:d.id,co:typeof x=='string'?x:'ine',detail:String(x&&x.message||x)})}};
