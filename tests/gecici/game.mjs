// open(save, opts) → { page, ctx, errors, saved }
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
export const browser = await chromium.launch();
export const ROOT='/home/user/kilic-ustasi-arena/v2/js/';
export async function open(save=null,{w=390,h=844,touch=true,dpr=1,raw=null}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,serviceWorkers:'block',deviceScaleFactor:dpr}),page=await ctx.newPage(),errors=[];page.setDefaultTimeout(15000);
  page.on('console',m=>m.type()==='error'&&errors.push(m.text()));page.on('pageerror',e=>errors.push(e.stack||String(e)));
  await ctx.route(u=>u.origin!=='http://127.0.0.1:8777',r=>{const url=r.request().url();if(!/supabase\.co/.test(url)){errors.push('dış '+url);return r.abort()}
    return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:r.request().method()==='OPTIONS'?'':JSON.stringify(url.includes('/auth/')?{id:'d',is_anonymous:false}:[{role:'admin'}])})});
  await ctx.addInitScript(save=>{localStorage.setItem('kilic_ustasi_auth_v1',JSON.stringify({access_token:'s',user:{id:'d'},expires_at:Date.now()/1000+9e4}));if(save&&!localStorage.getItem('kua2_save'))localStorage.setItem('kua2_save',JSON.stringify({damga:Date.now(),veri:save}))},save);
  await page.goto('http://127.0.0.1:8777/home/user/kilic-ustasi-arena/v2/');
  return {page,ctx,errors,saved:()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kua2_save')||'{}').veri)};
}
const S=await import(ROOT+'core/save.js'),T=await import(ROOT+'core/story.js');
export function make(n,hero='alaz',edit=()=>{}){let s=S.freshSave(Date.now());T.chooseHero(s,hero);s.altin=5000;s.enBolum=n;T.advanceStory(s);for(const id of Object.keys(T.SCENES))T.seeScene(s,id);for(const id of Object.keys(T.MEMORIES))T.openMemory(s,id);s.tanidik=['hamleci','okcu','kalkanli','bekci','mizrakci','davulcu','akinci','kancaci','havanci','diken','buz','yildirim','ates'];edit(s,T);return s}
