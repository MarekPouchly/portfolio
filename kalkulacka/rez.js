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
})(typeof module!='undefined'?module.exports:(self.REZ={}));
