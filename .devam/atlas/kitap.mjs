const S=await import('/home/user/kilic-ustasi-arena/tests/v2.source.mjs'),F=await import('/home/user/kilic-ustasi-arena/v2/js/atlas/functions.js');
const g=S.readGraph(); const have=new Set(Object.values(F.BOOK).flatMap(b=>Object.keys(b.islev)));
for(const f of g){ if(F.fileOf(f.id)!==f.file) console.log('EKSİK/YANLIŞ',f.file,f.id,F.fileOf(f.id)); have.delete(f.id);} console.log('fazla',[...have]); 
const said={}; for(const b of Object.values(F.BOOK)) for(const [k,v] of Object.entries(b.islev)) (said[v]??=[]).push(k); for(const [v,k] of Object.entries(said)) if(k.length>1) console.log('aynı cümle',v,k); console.log(g.length);
