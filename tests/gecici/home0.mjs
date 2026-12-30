import {open,make,browser} from './game.mjs';
for(const [i,[w,h]] of [[390,844],[320,568],[844,390],[1280,800]].entries()){const g=await open(make(120),{w,h});await g.page.waitForSelector('.camp .btn.primary');await g.page.waitForTimeout(900);await g.page.screenshot({path:`home${i}.png`});console.log(g.errors)}
await browser.close();
