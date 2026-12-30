import { createRequire } from 'node:module'; const acorn = createRequire('/opt/node-tools/node_modules/')('acorn');
import { readFileSync } from 'node:fs'; const S = await import('/home/user/kilic-ustasi-arena/tests/v2.source.mjs');
const root='/home/user/kilic-ustasi-arena/v2/js/', g=S.readGraph(), base=f=>f.split('/').at(-1).slice(0,-3); let miss=0, extra=0;
for (const file of S.FILES) { const src=readFileSync(root+file,'utf8'), ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module'}), b=base(file), ents=g.filter(f=>f.file===file);
  // acorn tarafı: adlandırılmış işlev düğümleri sırayla
  const fns=[]; const isFn=n=>n&&/Function/.test(n.type);
  const scopeOf=(n,parent)=>({parent,vars:new Map()});
  const patt=(p,cb)=>{ if(!p)return; if(p.type==='Identifier')cb(p.name); else if(p.type==='ObjectPattern')p.properties.forEach(q=>patt(q.type==='RestElement'?q.argument:q.value,cb)); else if(p.type==='ArrayPattern')p.elements.forEach(q=>patt(q,cb)); else if(p.type==='AssignmentPattern')patt(p.left,cb); else if(p.type==='RestElement')patt(p.argument,cb); };
  const refs=[]; // {name, scope, owner}
  const byPos=new Map(); // pos→entity id
  const names=[]; (function find(n,up){ if(!n||typeof n!=='object')return; if(Array.isArray(n)){n.forEach(x=>find(x,up));return;} if(!n.type)return; let nm=''; if(n.type==='FunctionDeclaration')nm=[n.id.name,n.start]; if(n.type==='VariableDeclarator'&&isFn(n.init))nm=[n.id.name,n.start]; if(n.type==='Property'&&isFn(n.value))nm=[n.key.name||n.key.value,n.start]; if(nm)names.push([...nm,n]); for(const k in n)if(!['type','start','end'].includes(k))find(n[k]);})(ast.body);
  let i=0; const used=[]; for(const e of ents){ // sırayla eşle
    const k=names.findIndex((x,j)=>j>=i&&x[0]===e.name&&!used.includes(j)); if(k<0){console.log('eşleşmedi',e.id);continue;} used.push(k); byPos.set(names[k][2],e.id); i=k+1; }
  const walk=(n,scope,owner)=>{ if(!n||typeof n!=='object')return; if(Array.isArray(n)){n.forEach(x=>walk(x,scope,owner));return;} if(!n.type)return; const id=byPos.get(n); const own=id||owner;
    if(n.type==='FunctionDeclaration'){ const s={parent:scope,vars:new Map()}; n.params.forEach(p=>patt(p,x=>s.vars.set(x,null))); hoist(n.body.body,s); n.params.forEach(p=>walk(p,s,own)); n.body.body.forEach(x=>walk(x,s,own)); return; }
    if(isFn(n)){ const s={parent:scope,vars:new Map()}; n.params.forEach(p=>patt(p,x=>s.vars.set(x,null))); if(n.body.type==='BlockStatement'){hoist(n.body.body,s);n.params.forEach(p=>walk(p,s,own));n.body.body.forEach(x=>walk(x,s,own));} else {n.params.forEach(p=>walk(p,s,own));walk(n.body,s,own);} return; }
    if(n.type==='BlockStatement'||/^For/.test(n.type)){ const s={parent:scope,vars:new Map()}; hoist(n.body?.length!==undefined?n.body:[n.init,n.left].filter(Boolean),s); for(const k in n)if(!['type','start','end'].includes(k))walk(n[k],s,own); return; }
    if(n.type==='Identifier'){ refs.push([n.name,scope,own]); return; }
    if(n.type==='MemberExpression'){ walk(n.object,scope,own); if(n.computed)walk(n.property,scope,own); return; }
    if(n.type==='Property'){ if(n.computed)walk(n.key,scope,own); walk(n.value,scope,own); return; }
    if(n.type==='VariableDeclarator'){ if(n.id.type!=='Identifier')walk(n.id,scope,own); walk(n.init,scope,own); return; }
    if(n.type==='ImportDeclaration')return;
    for(const k in n)if(!['type','start','end'].includes(k))walk(n[k],scope,own); };
  const hoist=(list,s)=>{ for(const n of list||[]){ if(!n)continue; const d=n.type==='ExportNamedDeclaration'?n.declaration:n; if(d?.type==='FunctionDeclaration')s.vars.set(d.id.name,byPos.get(d)||null); if(d?.type==='VariableDeclaration')d.declarations.forEach(v=>patt(v.id,x=>s.vars.set(x,byPos.get(v)||null))); if(d?.type==='ImportDeclaration')d.specifiers.forEach(x=>s.vars.set(x.local.name,`${base(d.source.value)}.${x.imported.name}`)); } };
  const top={parent:null,vars:new Map()}; hoist(ast.body,top); walk(ast.body,top,null);
  const ids=new Set(g.map(f=>f.id)); const real={}; for(const [nm,sc,ow] of refs){ if(!ow)continue; let s=sc; while(s&&!s.vars.has(nm))s=s.parent; const t=s?.vars.get(nm); if(t&&ids.has(t)&&t!==ow)(real[ow]??=new Set()).add(t); }
  for(const e of ents){ const r=real[e.id]||new Set(); for(const t of r) if(!e.calls.includes(t)){miss++;console.log('EKSİK',e.id,'→',t);} for(const c of e.calls) if(!r.has(c)&&c.split('.')[0]===b){extra++;console.log('FAZLA',e.id,'→',c);} for(const c of e.calls) if(!r.has(c)&&c.split('.')[0]!==b&&[...top.vars.values()].includes(c)){extra++;console.log('FAZLA+',e.id,'→',c);} }
} console.log({miss,extra,n:g.length});
