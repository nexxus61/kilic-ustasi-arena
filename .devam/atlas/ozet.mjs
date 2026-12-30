/* Çekirdeğin çıktısının özeti: sabitleri adlandırmak davranışı değiştirmemeli. */
import { createHash } from 'node:crypto';
const c = '/home/user/kilic-ustasi-arena/v2/js/core/';
const [road, forge, mastery, battle] = await Promise.all(['road','forge','mastery','battle'].map(f => import(c+f+'.js')));
const h = createHash('sha256'), add = x => h.update(JSON.stringify(x));
for (let n = 1; n <= 100; n++) add([road.pressureAt(n), road.growthAt(n), road.goldAt(n), road.goldAt(n, true), road.budgetAt(n), road.roomPlan(n), road.roomPlan(n, 100)]);
for (let l = 0; l <= 25; l++) add([forge.priceOf(l), forge.opensAt(l)]); for (let n = 0; n <= 100; n++) add(forge.capOf(n));
for (let act = 1; act <= 10; act++) { let i = 0; const w = battle.createBattle({ plan: road.actPlan(act), seed: act }); const inp = { move: () => ({ x: Math.cos(i / 40), y: Math.sin(i / 40) }), held: k => k === 'vur', consume: k => (k === 'atil' && i % 97 === 0) || (k === 'don' && i % 211 === 0) }; w.hero.hpMax = w.hero.hp = 1e5; for (; i < 9000; i++) { battle.step(w, inp); if (i % 50 === 0) add([w.hero.x, w.hero.y, w.hero.hp, w.enemies.map(e => [e.x, e.y, e.hp, e.state]), w.room, w.phase]); add(w.events); w.events.length = 0; } }
console.log(h.digest('hex'));
