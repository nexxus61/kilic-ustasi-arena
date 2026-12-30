const M = await import('/home/user/kilic-ustasi-arena/v2/js/atlas/machines.js'); const S=await import('/home/user/kilic-ustasi-arena/v2/js/core/save.js');
let bad=0,n=0; const worst={};
const save=S.freshSave(); 
for (const m of M.MACHINES) { const v0=m.bas(save); const t=performance.now(); let max=0;
  const all=[]; for (const a of m.ayar) { const opts=a.tip==='cubuk'?[a.min,Math.round((a.min+a.max)/2/a.adim)*a.adim,a.max]:a.tip==='sec'?a.liste.map(x=>x[0]):[false,true]; all.push([a.k,opts]); }
  const tries=[]; for(const [k,o] of all) for(const x of o) tries.push([[k,x]]); for(let i=0;i<150;i++) tries.push(all.map(([k,o])=>[k,o[Math.random()*o.length|0]]));
  for (const tr of tries) { const v={...v0}; for(const [k,x] of tr) { M.turn(m,v,k,x); }
    let r; try { r=m.hesap(v);} catch(e){ console.log('HATA',m.id,JSON.stringify(v),e.stack.split('\n').slice(0,3).join('|')); bad++; break; }
    n++; const d=Math.abs(r.motor.beklenen-r.motor.olculen); if(d>max)max=d; if(!(d<=r.motor.pay+1e-9)) { bad++; if((worst[m.id]=(worst[m.id]||0)+1)<4) console.log('KÖTÜ',m.id,JSON.stringify(v),r.motor); }
  } console.log(m.id.padEnd(9),'en büyük fark',max.toFixed(4),((performance.now()-t)/tries.length).toFixed(2)+' ms/hesap', M.outcome(m.hesap(v0)).toFixed(3), m.hesap(v0).yani); }
console.log(n,'hesap',bad,'kötü');
