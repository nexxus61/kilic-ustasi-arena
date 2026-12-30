import {make,browser,ROOT} from './game.mjs'; await browser.close();
const {testSave}=await import(ROOT+'core/testbed.js');
for(const tam of [false,true]){const s=testSave(make(24),{bolum:777,kahraman:'sera',tam});console.log(tam,s.enBolum,s.kosu,JSON.stringify(s.demirci),JSON.stringify(s.kostum).slice(0,200),s.runler.acik,s.tilsim.acik.length,JSON.stringify(s.ulti).slice(0,200))}
for(const n of [1,5,11,50,500,501,750,1000]){const s=testSave(make(24),{bolum:n,kahraman:'alaz',tam:true});console.log(n,s.enBolum,s.kosu&&s.kosu.bolum,s.hikaye.lobiDurumu)}
