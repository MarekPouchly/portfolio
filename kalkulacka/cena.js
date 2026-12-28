// Výpočet ceny z hmotnosti, času a počtu kusov. Diel sa počíta zvlášť, príprava a najmenšia objednávka za celok.
(function(G){G.diel=function(C,m,v,r,ks){const M=C.materialy[m],medz=8,pl=[250,250];
 // koľko kusov sa zmestí na platňu
 const naPl=Math.max(1,Math.max(Math.floor((pl[0]+medz)/(r.X+medz))*Math.floor((pl[1]+medz)/(r.Y+medz)),Math.floor((pl[0]+medz)/(r.Y+medz))*Math.floor((pl[1]+medz)/(r.X+medz)))),platne=Math.ceil(ks/naPl);
 // chladenie vrstvy sa pri viacerých kusoch na platni stráca
 const poslednych=ks-(platne-1)*naPl,ch=(platne-1)*Math.max(0,v.cas+v.chlad-naPl*v.cas)+Math.max(0,v.cas+v.chlad-poslednych*v.cas),cas=(ks*v.cas+ch)/3600+platne*C.rozohrev/60;
 const zl=1-C.zlavaSeria*Math.min(1,Math.log(ks)/Math.log(C.zlavaOd));
 const p={material:ks*v.gramy/1000*M.kg*M.zmatky,tlac:cas*C.hodina*zl,praca:ks*C.kus*(.6+.4*zl),podpery:ks*r.podPlocha/100*C.podpery};
 let s=0;for(const k in p)s+=p[k];return{polozky:p,sucet:s,cas,platne,naPl}};
// príprava rastie rovnomerne: D = diely, nast = koľko rôznych nastavení tlače majú
G.spolu=function(C,D,nast=1){const pr=C.priprava+(D.length-1)*C.dalsiModel+(nast-1)*C.ineNastavenie,p={material:0,tlac:0,praca:0,podpery:0,priprava:pr};let cas=0,s=pr;for(const d of D){for(const k in d.polozky)p[k]+=d.polozky[k];cas+=d.cas;s+=d.sucet}return{polozky:p,spolu:Math.max(C.minimum,Math.round(s*10)/10),minimum:s<C.minimum,sucet:s,cas}}
})(typeof module!='undefined'?module.exports:(self.CENA={}));
