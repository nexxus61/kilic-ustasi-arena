import { createRequire } from 'node:module';
const acorn = createRequire('/opt/node-tools/node_modules/')('acorn');
import { readFileSync, readdirSync } from 'node:fs';
const root = '/home/user/kilic-ustasi-arena/v2/js/';
const files = ['core/','view/','','shell/'].flatMap(d => readdirSync(root+d).filter(f=>f.endsWith('.js')).map(f=>d+f));
const isFn = n => n && (n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression');
let tot=0;
for (const f of files) {
  const src = readFileSync(root+f,'utf8'); const ast = acorn.parse(src,{ecmaVersion:'latest',sourceType:'module'});
  const out=[];
  const walk=(n,depth,owner)=>{ if(!n||typeof n!=='object')return; if(Array.isArray(n)){n.forEach(x=>walk(x,depth,owner));return;}
    if(!n.type)return; let name='';
    if(n.type==='FunctionDeclaration') name=n.id.name;
    if(n.type==='VariableDeclarator'&&isFn(n.init)) name=n.id.name;
    if(n.type==='Property'&&isFn(n.value)&&!n.computed) name='.'+(n.key.name||n.key.value);
    if(name){ const len=(n.end-n.start); out.push([depth,(owner?owner+'>':'')+name,len]); }
    for(const k of Object.keys(n)) if(k!=='type'&&k!=='start'&&k!=='end') walk(n[k], name?depth+1:depth, name?name:owner);
  };
  walk(ast.body,0,'');
  const top=out.filter(o=>o[0]===0), nest=out.filter(o=>o[0]>0&&o[2]>60);
  tot+=top.length; console.log(`\n${f} [${top.length}+${nest.length}]: ${top.map(o=>o[1]).join(' ')}\n    · ${nest.map(o=>o[1]).join(' ')}`);
}
console.log(tot);
