// Rozreže model na vrstvy a spočíta materiál a čas tlače. Beží v prehliadači (worker) aj v Node.
(function(G){'use strict';
const S=Math.sqrt,PI=Math.PI;
// ---------- načítanie STL ----------
function stl(buf){const dv=new DataView(buf),n=buf.byteLength>=84?dv.getUint32(80,true):0;
 if(n&&buf.byteLength>=84+50*n&&(84+50*n==buf.byteLength||!/^\s*solid[\s\S]{0,400}facet/.test(new TextDecoder().decode(buf.slice(0,600))))){const t=new Float32Array(n*9);let o=84;for(let i=0;i<n;i++,o+=50)for(let k=0;k<9;k++)t[i*9+k]=dv.getFloat32(o+12+k*4,true);return t}
 const a=[],re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g,s=new TextDecoder().decode(buf);let m;while(m=re.exec(s))a.push(+m[1],+m[2],+m[3]);return new Float32Array(a.slice(0,a.length-a.length%9))}
// ---------- základné údaje ----------
function info(t){let v=0,a=0,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];const e=new Map(),q=x=>Math.round(x*1e3),key=(i)=>q(t[i])+','+q(t[i+1])+','+q(t[i+2]);const kontrola=t.length<9*4e5;
 for(let i=0;i<t.length;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=t.subarray(i,i+9);v+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;const ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az;a+=S((uy*wz-uz*wy)**2+(uz*wx-ux*wz)**2+(ux*wy-uy*wx)**2)/2;
  for(let k=0;k<9;k++){const c=t[i+k],d=k%3;if(c<lo[d])lo[d]=c;if(c>hi[d])hi[d]=c}
  if(kontrola){const k=[key(i),key(i+3),key(i+6)];if(k[0]!=k[1]&&k[1]!=k[2]&&k[0]!=k[2])for(let j=0;j<3;j++){const f=k[j],g=k[(j+1)%3],r=f<g;const w=r?f+'|'+g:g+'|'+f;e.set(w,(e.get(w)||0)+(r?1:-1))}}}
 let diery=0;for(const x of e.values())if(x)diery++;return{objem:Math.abs(v),znamienko:v<0?-1:1,povrch:a,lo,hi,rozmer:hi.map((x,i)=>x-lo[i]),troj:t.length/9,diery}}
// ---------- natočenie ----------
function matica(n){ // otočí smer n nadol
 const[x,y,z]=n,c=-z;if(c>.99999)return[1,0,0,0,1,0,0,0,1];if(c<-.99999)return[1,0,0,0,-1,0,0,0,-1];
 // os = n × (0,0,-1)
 let ax=-y,ay=x;const l=S(ax*ax+ay*ay);ax/=l;ay/=l;const s=l,k=1-c;return[c+ax*ax*k,ax*ay*k,ay*s,ax*ay*k,c+ay*ay*k,-ax*s,-ay*s,ax*s,c]}
function otoc(t,m){const r=new Float32Array(t.length);let lx=1e9,ly=1e9,lz=1e9;for(let i=0;i<t.length;i+=3){const x=t[i],y=t[i+1],z=t[i+2],a=m[0]*x+m[1]*y+m[2]*z,b=m[3]*x+m[4]*y+m[5]*z,c=m[6]*x+m[7]*y+m[8]*z;r[i]=a;r[i+1]=b;r[i+2]=c;if(a<lx)lx=a;if(b<ly)ly=b;if(c<lz)lz=c}for(let i=0;i<r.length;i+=3){r[i]-=lx;r[i+1]-=ly;r[i+2]-=lz}return r}
const PREVIS=Math.cos(31*PI/180);
function natocenie(t,plocha,vrstva){const n=t.length/9,N=new Float32Array(n*4);const sk=new Map();
 for(let i=0;i<n;i++){const o=i*9,ux=t[o+3]-t[o],uy=t[o+4]-t[o+1],uz=t[o+5]-t[o+2],wx=t[o+6]-t[o],wy=t[o+7]-t[o+1],wz=t[o+8]-t[o+2];let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;const l=S(x*x+y*y+z*z)||1;x/=l;y/=l;z/=l;N[i*4]=x;N[i*4+1]=y;N[i*4+2]=z;N[i*4+3]=l/2;const k=Math.round(x*25)+','+Math.round(y*25)+','+Math.round(z*25);const g=sk.get(k)||[0,0,0,0];g[0]+=x*l;g[1]+=y*l;g[2]+=z*l;g[3]+=l/2;sk.set(k,g)}
 const kand=[[0,0,-1],[0,0,1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];for(const g of[...sk.values()].sort((a,b)=>b[3]-a[3]).slice(0,14)){const l=S(g[0]**2+g[1]**2+g[2]**2)||1;kand.push([g[0]/l,g[1]/l,g[2]/l])}
 const von=[];kand.forEach((d,ix)=>{if(kand.slice(0,ix).some(q=>q[0]*d[0]+q[1]*d[1]+q[2]*d[2]>.9995))return;const m=matica(d);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];const Z=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0;for(let j=0;j<3;j++){const o=i*9+j*3,x=t[o],y=t[o+1],z=t[o+2],p=[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];for(let q=0;q<3;q++){if(p[q]<lo[q])lo[q]=p[q];if(p[q]>hi[q])hi[q]=p[q]}s+=p[2]}Z[i]=s/3}
  let kontakt=0,pod=0;for(let i=0;i<n;i++){const nz=m[6]*N[i*4]+m[7]*N[i*4+1]+m[8]*N[i*4+2],a=N[i*4+3],h=Z[i]-lo[2];if(nz<-.985&&h<.25)kontakt+=a*-nz;else if(nz<-PREVIS)pod+=a*-nz*h}
  const X=hi[0]-lo[0],Y=hi[1]-lo[1],H=hi[2]-lo[2],mala=Math.max(0,1-kontakt/Math.max(30,H*H*.04));
  von.push({m,X,Y,H,kontakt,pod,sk:pod*.3+H/vrstva*22+mala*(H*H*2+1500)})});
 // na platni otočiť tak, aby diel zabral čo najmenej miesta
 von.sort((a,b)=>a.sk-b.sk);const kr=Math.max(3,3*Math.ceil(t.length/3/40000));von.slice(0,6).forEach(o=>{const m=o.m;let naj=o.X*o.Y*.98,u=0,XY=null;for(let g=5;g<90;g+=5){const c=Math.cos(g*PI/180),s=Math.sin(g*PI/180);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<t.length;i+=kr){const x=m[0]*t[i]+m[1]*t[i+1]+m[2]*t[i+2],y=m[3]*t[i]+m[4]*t[i+1]+m[5]*t[i+2],a=c*x-s*y,b=s*x+c*y;if(a<a0)a0=a;if(a>a1)a1=a;if(b<b0)b0=b;if(b>b1)b1=b}if((a1-a0)*(b1-b0)<naj){naj=(a1-a0)*(b1-b0);u=g;XY=[a1-a0,b1-b0]}}if(u){const c=Math.cos(u*PI/180),s=Math.sin(u*PI/180);o.m=[c*m[0]-s*m[3],c*m[1]-s*m[4],c*m[2]-s*m[5],s*m[0]+c*m[3],s*m[1]+c*m[4],s*m[2]+c*m[5],m[6],m[7],m[8]];[o.X,o.Y]=XY}});
 von.forEach(o=>{o.vojde=o.H<=G.PLOCHA[2]&&((o.X<=plocha[0]&&o.Y<=plocha[1])||(o.X+o.Y)/1.4143<=Math.min(plocha[0],plocha[1]))});
 von.sort((a,b)=>(b.vojde-a.vojde)||a.sk-b.sk);return von}
// ---------- vzdialenosť k okraju (chamfer) ----------
function vzdial(I,w,h,px,D){const a=px,b=px*1.4142,c=px*2.236,V=1e6;let n=0;for(let i=0;i<w*h;i++)D[i]=I[i]?V:0;
 for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++)if(D[i]){let d=D[i];let q;if((q=D[i-1]+a)<d)d=q;if((q=D[i-w]+a)<d)d=q;if((q=D[i-w-1]+b)<d)d=q;if((q=D[i-w+1]+b)<d)d=q;D[i]=d}
 for(let y=h-2;y>0;y--)for(let i=y*w+w-2,x=w-2;x>0;x--,i--)if(D[i]){let d=D[i];let q;if((q=D[i+1]+a)<d)d=q;if((q=D[i+w]+a)<d)d=q;if((q=D[i+w+1]+b)<d)d=q;if((q=D[i+w-1]+b)<d)d=q;D[i]=d}}
// ---------- rezanie ----------
function rez(t,o){const{vrstva,steny,sirka=.44}=o,hore=Math.ceil(1/vrstva-1e-6)*vrstva+(o.mostik??.12),dole=Math.ceil(.7/vrstva-1e-6)*vrstva;let X=0,Y=0,H=0;for(let i=0;i<t.length;i+=3){if(t[i]>X)X=t[i];if(t[i+1]>Y)Y=t[i+1];if(t[i+2]>H)H=t[i+2]}
 const px=Math.max(.16,Math.min(.8,Math.max(X,Y)/(o.jemnost||420))),w=Math.ceil(X/px)+5,h=Math.ceil(Y/px)+5,WH=w*h,jx=.31831*px-2*px,jy=.27183*px-2*px; // pixel (x,y) -> stred
 // stĺpce: priesečníky so zvislicami
 const nt=t.length/9;let poc=new Uint32Array(WH+1);const prejdi=f=>{for(let i=0;i<nt;i++){const q=i*9,ax=t[q],ay=t[q+1],az=t[q+2],bx=t[q+3],by=t[q+4],bz=t[q+5],cx=t[q+6],cy=t[q+7],cz=t[q+8],d=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(d)<1e-9)continue;
   const x0=Math.ceil((Math.min(ax,bx,cx)-jx)/px),x1=Math.floor((Math.max(ax,bx,cx)-jx)/px),y0=Math.ceil((Math.min(ay,by,cy)-jy)/px),y1=Math.floor((Math.max(ay,by,cy)-jy)/px);if(x1<x0||y1<y0)continue;const s=d>0?1:-1;
   let n2=null;for(let y=y0;y<=y1;y++){const Py=y*px+jy;for(let x=x0;x<=x1;x++){const Px=x*px+jx,u=((bx-Px)*(cy-Py)-(by-Py)*(cx-Px))/d,v=((cx-Px)*(ay-Py)-(cy-Py)*(ax-Px))/d,r=1-u-v;if(u<0||v<0||r<0)continue;
     if(n2===null){const ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az,nx=uy*wz-uz*wy,ny=uz*wx-ux*wz;n2=d/S(nx*nx+ny*ny+d*d)}f(y*w+x,u*az+v*bz+r*cz,s,n2)}}}};
 prejdi(p=>poc[p+1]++);for(let i=0;i<WH;i++)poc[i+1]+=poc[i];const Zs=new Float32Array(poc[WH]),Ns=new Float32Array(poc[WH]),pis=poc.slice();prejdi((p,z,s,n)=>{const k=pis[p]++;Zs[k]=z;Ns[k]=n});
 // plné úseky v každom stĺpci [z dole, z hore, treba podperu]
 const us=[],uz=new Uint32Array(WH+1);const tmp=[];let podpora=0,podStlp=0,podPlocha=0;
 for(let p=0;p<WH;p++){uz[p]=us.length/3;const a=poc[p],b=poc[p+1];if(a==b)continue;tmp.length=0;for(let k=a;k<b;k++)tmp.push(k);tmp.sort((i,j)=>Zs[i]-Zs[j]);let c=0,z0=0,n0=0,min=0;let sum=0;for(const k of tmp){sum+=Ns[k]<0?1:-1}
  for(const k of tmp){const pred=c;c+=Ns[k]<0?1:-1;if(pred<=0&&c>0){z0=Zs[k];n0=Ns[k]}else if(pred>0&&c<=0){const z1=Zs[k];if(z1-z0>.02){const L=us.length;if(L/3>uz[p]&&z0-us[L-2]<.05)us[L-2]=z1;else us.push(z0,z1,z0>.3&&n0<-PREVIS?1:0)}c=0}else if(c<0)c=0}}
 uz[WH]=us.length/3;const U=new Float32Array(us);
 // morfologické otvorenie: ostane len to, kam sa zmestí kruh s polomerom r
 const E2=new Uint8Array(WH),otvor=(Z,C,D,r)=>{vzdial(Z,w,h,px,D);for(let p=0;p<WH;p++)E2[p]=D[p]-px*.5>=r?0:1;vzdial(E2,w,h,px,D);for(let p=0;p<WH;p++)C[p]=Z[p]&&(!E2[p]||D[p]-px*.5<=r)?1:0};
 // vrstvy
 const nv=Math.max(1,Math.round(H/vrstva)),krok=Math.max(1,Math.ceil(nv/(o.vrstiev||240))),K=Math.ceil(nv/krok),dz=H/K;
 // presný obvod a obsah z trojuholníkov
 const P=new Float64Array(K),A=new Float64Array(K);for(let i=0;i<nt;i++){const q=i*9;const z=[t[q+2],t[q+5],t[q+8]],lo=Math.min(...z),hi=Math.max(...z);if(hi-lo<1e-6)continue;for(let k=Math.max(0,Math.ceil(lo/dz-.5));k<K&&(k+.5)*dz<hi;k++){const zz=(k+.5)*dz+1e-5,pt=[];for(let j=0;j<3;j++){const j2=(j+1)%3,a=z[j],b=z[j2];if((a<=zz)!=(b<=zz)){const f=(zz-a)/(b-a);pt.push([t[q+j*3]+f*(t[q+j2*3]-t[q+j*3]),t[q+j*3+1]+f*(t[q+j2*3+1]-t[q+j*3+1]),a<=zz])}}if(pt.length==2){let[a,b]=pt;if(a[2]){[a,b]=[b,a]}P[k]+=S((a[0]-b[0])**2+(a[1]-b[1])**2);A[k]+=(a[0]*b[1]-a[1]*b[0])/2}}}
 const I=new Uint8Array(WH),B=new Uint8Array(WH),R2=new Uint8Array(WH),D=new Float32Array(WH),Pr=new Uint8Array(WH),von=[];const a2=px*px,Wn=steny*sirka;let mal=0;
 const podVrst=new Float64Array(K+1); // pôdorys podpier po vrstvách
 {const F=new Uint8Array(WH);let je=0;for(let p=0;p<WH;p++)for(let u=uz[p];u<uz[p+1];u++)if(U[u*3+2]){F[p]=1;je=1}
  if(je){otvor(F,Pr,D,.6);for(let p=0;p<WH;p++)if(Pr[p])for(let u=uz[p];u<uz[p+1];u++)if(U[u*3+2]){const z0=U[u*3],d=u>uz[p]?U[u*3-2]:0,g=z0-d;if(g<.4)continue;podpora+=g*a2;podPlocha+=a2;const k1=Math.min(K,Math.floor(z0/dz));for(let q=Math.floor(d/dz);q<k1;q++)podVrst[q]+=a2}}}
 for(let k=0;k<K;k++){const z=(k+.5)*dz;let n=0;for(let p=0;p<WH;p++){let v=0,s=0;for(let u=uz[p];u<uz[p+1];u++){const z0=U[u*3],z1=U[u*3+1];if(z0>z)break;if(z<z1){v=1;if(z1-z<hore||z-z0<dole)s=1;break}}I[p]=v;B[p]=s;n+=v}
  vzdial(I,w,h,px,D);let r0=0,r1=0,pl=0,ri=0;for(let p=0;p<WH;p++)if(I[p]){const d=D[p]-px*.5+px*.0;R2[p]=0;if(d<sirka)r0++;else if(d<Wn)r1++;else if(B[p])pl++;else{ri++;R2[p]=1}}else R2[p]=0;
  // plná výplň presahuje kúsok do riedkej, aby sa mala čoho chytiť; zvyšky pod 15 mm² sú plné
  if(ri&&pl){for(let p=0;p<WH;p++)E2[p]=I[p]&&B[p]&&D[p]-px*.5>=Wn?0:1;vzdial(E2,w,h,px,D);let q=0;for(let p=0;p<WH;p++)if(R2[p]&&D[p]-px*.5<(o.presah??1.8)){q++;R2[p]=0}pl+=q;ri-=q}
  if(ri){const zas=[];for(let p0=0;p0<WH;p0++)if(R2[p0]){let m=0;zas.length=0;zas.push(p0);R2[p0]=0;while(zas.length){const p=zas.pop();m++;for(const q of[p-1,p+1,p-w,p+w])if(R2[q]){R2[q]=0;zas.push(q)}}if(m*a2<15){pl+=m;ri-=m}}}
  const Ar=A[k]>0?A[k]:n*a2,m=n?Ar/(n*a2):0;let vonk=Math.min(P[k]*sirka*.985,Ar),zv=Ar-vonk,su=(r1+pl+ri)||1;
  von.push({A:Ar,P:P[k],vonk,vnut:zv*r1/su,plna:zv*pl/su,riedka:zv*ri/su,kotva:ri?Math.min(.125*P[k],zv*ri/su*.6):0,pod:podVrst[k]})}
 for(let k=0;k<K;k++)von[k].pod=podVrst[k];
 return{X,Y,H,K,dz,krok,nv,px,vrstvy:von,podpora,podPlocha}}
// ---------- čas a hmotnosť ----------
function rychl(L,v,a){return L>v*v/a?L/(L/v+v/a):.5*S(L*a)}
const T={vonk:[200,5000],vnut:[300,10000],plna:[250,10000],riedka:[270,10000],pod:[150,10000]};
function vyhodnot(r,o){const{vrstva,vypln,hustota,prietok,sirka=.44,minVrstva=6}=o,C=G.KAL;let V={vonk:0,vnut:0,plna:0,riedka:0,pod:0},cas=0,chlad=0;const mnoz=r.dz/vrstva; // koľko skutočných vrstiev zastupuje jedna vzorka
 r.vrstvy.forEach((l,k)=>{const s=l.plna+l.riedka+l.vnut,hyd=l.P?4*l.A/l.P:1,Lp=Math.max(2,Math.min(80,l.P/C.rohy)),Li=Math.max(1.2,Math.min(120,hyd*C.dlz));
  const f={vonk:l.vonk,vnut:l.vnut,plna:l.plna,riedka:l.riedka*vypln+l.kotva*(1-vypln),pod:l.pod*C.podHust};if(vypln>=.99){f.plna+=f.riedka;f.riedka=0}
  let t=0,t1=0;for(const x in f){if(!f[x])continue;t1+=f[x]/sirka/C.prva;V[x]+=f[x]*r.dz;const L=x=='vonk'||x=='vnut'?Lp:x=='pod'?12:x=='riedka'?Li*1.4:Li,v=rychl(L,T[x][0],T[x][1]),q=Math.min(prietok,v*sirka*vrstva);t+=f[x]*vrstva/q}
  t+=C.vrstva+C.presun*S(l.A)/10+(l.pod?C.podPresun:0);const t2=Math.max(t,minVrstva);if(!k)cas+=Math.max(0,t1-t2);cas+=t*mnoz;chlad+=(t2-t)*mnoz});
 const podKon=r.podPlocha*vrstva*C.podKontakt;V.pod+=podKon;cas+=podKon/Math.min(prietok,6);let obj=0;for(const x in V)obj+=V[x];
 return{V,objem:obj,gramy:obj/1000*hustota,gPodpor:V.pod/1000*hustota,cas:cas*C.cas,chlad:chlad*C.cas}}
G.KAL={rohy:.178,dlz:.105,podHust:.118,vrstva:2.04,presun:.002,podPresun:8.94,podKontakt:6.43,prva:26.7,cas:1};G.PLOCHA=[250,250,256];
Object.assign(G,{stl,info,otoc,natocenie,rez,vyhodnot});
// ---------- viac dielov v jednom súbore ----------
// Súvislé telesá sa rozdelia, len ak je medzi nimi pri pohľade z niektorej strany medzera. Čo je zaklesnuté (pánty, reťaze, kĺby), vnorené alebo sa dotýka, ostane spolu.
function casti(t){const n=t.length/9,otec=new Int32Array(n);for(let i=0;i<n;i++)otec[i]=i;const kor=(o,i)=>{while(o[i]!=i)i=o[i]=o[o[i]];return i};
 {let v=16;while(v<n*6)v*=2;const H=new Int32Array(v).fill(-1),q=i=>Math.round(t[i]*500);for(let i=0;i<n*3;i++){const o=i*3,a=q(o),b=q(o+1),c=q(o+2);let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791));h=(h^h>>>15)&v-1;for(;;){const j=H[h];if(j<0){H[h]=i;break}const p=j*3;if(q(p)==a&&q(p+1)==b&&q(p+2)==c){const x=kor(otec,i/3|0),y=kor(otec,j/3|0);if(x!=y)otec[x]=y;break}h=h+1&v-1}}}
 const cis=new Map(),kde=new Int32Array(n),K=[];for(let i=0;i<n;i++){const r=kor(otec,i);let c=cis.get(r);if(c==null){c=K.length;cis.set(r,c);K.push({lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],n:0})}kde[i]=c;const k=K[c];k.n++;for(let j=0;j<9;j++){const x=t[i*9+j],a=j%3;if(x<k.lo[a])k.lo[a]=x;if(x>k.hi[a])k.hi[a]=x}}
 const m=K.length;if(m<2||m>4000)return[{t,ks:1}];
 const od=new Int32Array(m+1);for(let c=0;c<m;c++)od[c+1]=od[c]+K[c].n;const por=new Int32Array(n),w=od.slice();for(let i=0;i<n;i++)por[w[kde[i]]++]=i;
 let naj=0;for(const k of K)for(let a=0;a<3;a++)naj=Math.max(naj,k.hi[a]-k.lo[a]);const b=Math.max(.5,naj/900),M=.6;
 // obrys telesa pri pohľade pozdĺž osi
 const maska=(c,os)=>{const k=K[c];k.m??=[];if(k.m[os])return k.m[os];const u=(os+1)%3,v=(os+2)%3,x0=Math.floor(k.lo[u]/b),y0=Math.floor(k.lo[v]/b),W=Math.floor(k.hi[u]/b)-x0+1,V=Math.floor(k.hi[v]/b)-y0+1,D=new Uint8Array(W*V);
  for(let i=od[c];i<od[c+1];i++){const o=por[i]*9,P=[0,3,6].map(j=>[t[o+j+u]/b-x0,t[o+j+v]/b-y0]);for(let e=0;e<3;e++){const p=P[e],q=P[(e+1)%3],s=Math.ceil(Math.max(Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]))*2)+1;for(let j=0;j<=s;j++)D[Math.min(W-1,Math.floor(p[0]+(q[0]-p[0])*j/s))+W*Math.min(V-1,Math.floor(p[1]+(q[1]-p[1])*j/s))]=1}
   const ya=Math.min(P[0][1],P[1][1],P[2][1]),yb=Math.max(P[0][1],P[1][1],P[2][1]);for(let y=Math.max(0,Math.ceil(ya-.5));y<V&&y+.5<=yb;y++){let l=1e9,r=-1e9;for(let e=0;e<3;e++){const p=P[e],q=P[(e+1)%3],Y=y+.5;if((p[1]<=Y)!=(q[1]<=Y)){const x=p[0]+(q[0]-p[0])*(Y-p[1])/(q[1]-p[1]);if(x<l)l=x;if(x>r)r=x}}for(let x=Math.max(0,Math.floor(l));x<=r&&x<W;x++)D[x+W*y]=1}}
  return k.m[os]={x0,y0,W,V,D}};
 const medzera=(p,q)=>{for(let os=2;os>=0;os--){let A=maska(p,os),B=maska(q,os);if(A.W*A.V<B.W*B.V)[A,B]=[B,A];let dot=false;for(let y=0;y<B.V&&!dot;y++)for(let x=0;x<B.W;x++)if(B.D[x+y*B.W]){const X=x+B.x0-A.x0,Y=y+B.y0-A.y0;for(let j=-1;j<2&&!dot;j++)for(let i=-1;i<2;i++){const r=X+i,s=Y+j;if(r>=0&&s>=0&&r<A.W&&s<A.V&&A.D[r+s*A.W]){dot=true;break}}if(dot)break}if(!dot)return true}return false};
 const sk=new Int32Array(m);for(let i=0;i<m;i++)sk[i]=i;const rad=[...K.keys()].sort((a,c)=>K[a].lo[0]-K[c].lo[0]);
 for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){const p=rad[i],q=rad[j],A=K[p],B=K[q];if(B.lo[0]>A.hi[0]+M)break;if(B.lo[1]>A.hi[1]+M||A.lo[1]>B.hi[1]+M||B.lo[2]>A.hi[2]+M||A.lo[2]>B.hi[2]+M)continue;const x=kor(sk,p),y=kor(sk,q);if(x!=y&&!medzera(p,q))sk[x]=y}
 const G=new Map();for(let c=0;c<m;c++){const r=kor(sk,c);G.has(r)?G.get(r).push(c):G.set(r,[c])}
 let S=[...G.values()].map(l=>{const s={l,n:0,lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9]};for(const c of l){s.n+=K[c].n;for(let a=0;a<3;a++){s.lo[a]=Math.min(s.lo[a],K[c].lo[a]);s.hi[a]=Math.max(s.hi[a],K[c].hi[a])}}s.d=Math.hypot(...s.hi.map((x,a)=>x-s.lo[a]));return s}).sort((a,c)=>c.d-a.d);
 // omrvinky pod 2 mm nie sú diel, patria k najväčšiemu
 const drob=S.filter((s,i)=>i&&s.d<Math.min(2,S[0].d*.1)||s.n<4);S=S.filter(s=>!drob.includes(s));if(S.length<2)return[{t,ks:1}];for(const s of drob){S[0].l.push(...s.l);S[0].n+=s.n}
 for(const s of S){s.t=new Float32Array(s.n*9);let o=0;for(const c of s.l)for(let i=od[c];i<od[c+1];i++){s.t.set(t.subarray(por[i]*9,por[i]*9+9),o);o+=9}Object.assign(s,odtlacok(s.t))}
 // rovnaké kusy, aj pootočené, sú jeden diel s viacerými kusmi; zrkadlové nie
 const bl=(a,c,e)=>Math.abs(a-c)<=e*Math.max(Math.abs(a),Math.abs(c)),V=[];for(const s of S){const r=V.find(r=>r.n==s.n&&bl(r.V,s.V,2e-3)&&bl(r.A,s.A,1e-3)&&bl(r.R,s.R,1e-3)&&Math.abs(r.ch-s.ch)<=.05*Math.max(Math.abs(r.ch),Math.abs(s.ch))+1e-6);r?r.ks++:V.push({...s,ks:1})}
 return V.map(s=>({t:s.t,ks:s.ks}))}
// miery tvaru, ktoré sa otočením nezmenia; ch má pri zrkadlovom diele opačné znamienko
function odtlacok(t){const n=t.length/9,P=new Float64Array(n*4);let A=0,V=0,c=[0,0,0];const o0=[t[0],t[1],t[2]];for(let i=0;i<n;i++){const o=i*9,g=j=>t[o+j]-o0[j%3],ux=g(3)-g(0),uy=g(4)-g(1),uz=g(5)-g(2),wx=g(6)-g(0),wy=g(7)-g(1),wz=g(8)-g(2),x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx,a=Math.hypot(x,y,z)/2;V+=(g(0)*x+g(1)*y+g(2)*z)/6;A+=a;P[i*4]=a;for(let k=0;k<3;k++){const s=(g(k)+g(k+3)+g(k+6))/3;P[i*4+1+k]=s;c[k]+=a*s}}
 c=c.map(x=>x/A);let R=0;for(let i=0;i<n;i++){let r=0;for(let k=0;k<3;k++)r+=(P[i*4+1+k]-=c[k])**2;R+=P[i*4]*r}R=Math.sqrt(R/A)||1;const u=[0,0,0],M=[0,0,0,0,0,0,0,0,0];for(let i=0;i<n;i++){const a=P[i*4]/A,q=[1,2,3].map(k=>P[i*4+k]/R),r=q[0]**2+q[1]**2+q[2]**2;for(let k=0;k<3;k++){u[k]+=a*r*q[k];for(let l=0;l<3;l++)M[k*3+l]+=a*q[k]*q[l]}}
 const kr=v=>[0,3,6].map(k=>M[k]*v[0]+M[k+1]*v[1]+M[k+2]*v[2]),b=kr(u),d=kr(b);return{A,V:Math.abs(V),R,ch:u[0]*(b[1]*d[2]-b[2]*d[1])+u[1]*(b[2]*d[0]-b[0]*d[2])+u[2]*(b[0]*d[1]-b[1]*d[0])}}
G.casti=casti;
})(typeof module!='undefined'?module.exports:(self.REZ={}));
