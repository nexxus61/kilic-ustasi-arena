const D=await import('/home/user/kilic-ustasi-arena/v2/js/atlas/difficulty.js'); const F=await import('/home/user/kilic-ustasi-arena/v2/js/core/forge.js');
for(const a of D.AXES){ const t=performance.now(); console.log(a.k.padEnd(10), a.yaz(D.axisAt(a.k,1).now),'→',a.yaz(D.axisAt(a.k,100).now), D.axisAt(a.k,100).hard.toFixed(2),'| ölçülen', [1,30,60,100].map(n=>D.raceResult(a,n,true).toFixed(2)).join(' '),(performance.now()-t).toFixed(0)+'ms'); }
for(const n of [1,10,30,50,70,99,100]) console.log(n, D.balance(F.kitOf(),n), D.balance(D.bestKit(n),n));
