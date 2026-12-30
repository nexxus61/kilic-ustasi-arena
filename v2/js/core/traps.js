/* ============================================================================
 * traps.js — Tuzaklar: bekle → uyar → yak. Seni de rakibini de aynı kuralla vurur; rakibi üstüne çekmek veya itmek silahındır.
 * Uyarı süresi hiçbir zorlukta kısalmaz ve uyarının çizildiği alan yakılan alanın kendisidir.
 * ==========================================================================*/
import { HUNT, TRAPS } from './tuning.js';
import { lineDistance, touches } from './geometry.js';
import { reachOf } from './ground.js';
import { alive, hitEnemy, strikeHero, tell } from './combat.js';

/* plan: ground.js → layTraps(). Oda başında hepsi uykudadır; ilk uyarıları sıraya dizilir. */
export function createTraps(plan = []) {
  return plan.map((t, i) => ({ ...t, state: 'idle', t: 0, wait: TRAPS[t.kind].first + i * 0.7, blast: 0, struck: {} })); // blast: kaçıncı kez yaktı • struck: bu yakışta vurulan rakip → ne zaman
}
/* Havada olan yere basmaz: atlayan boss ve ATIL'daki kahraman. */
const grounded = e => alive(e) && !(e.state === 'strike' && e.move.kind === 'atla');
/* Gövdenin yalnızca ortası sayılır: kenarına değen yanmaz. */
const onIt = (s, e) => touches(s, e.x, e.y, e.r * 0.5);

function burn(w, tr) {
  const c = TRAPS[tr.kind], h = w.hero, s = tr.area;
  const heart = o => { if (s.kind === 'disc') return s; const k = ((o.x - s.x) * (s.x2 - s.x) + (o.y - s.y) * (s.y2 - s.y)) / c.len ** 2; return { x: s.x + (s.x2 - s.x) * k, y: s.y + (s.y2 - s.y) * k }; }; // itiş alanın ortasından dışarıya
  strikeHero(w, s, { ...heart(h), role: tr.kind, trap: true }, c.dmg);
  for (const e of w.enemies) {
    if (!grounded(e) || !onIt(s, e) || tr.t - (tr.struck[e.id] ?? -9) < c.again) continue;
    tr.struck[e.id] = tr.t; w.tally.trapped++;
    hitEnemy(w, e, { dmg: c.foe * w.growth.hp, poise: c.poise * w.growth.poise, push: c.push, ...heart(e), kind: 'tuzak', trap: tr.kind, through: true });
  }
}
/* dt: rakiplerin zamanı; kusursuz kaçınma tuzağı da yavaşlatır. Av baskısı bekleyişi kısaltır, uyarıyı kısaltmaz. */
export function stepTraps(w, dt) {
  const h = w.hero, asleep = w.phase === 'intro' || w.phase === 'clear';
  h.haste = 1; for (const e of w.enemies) e.haste = 1;
  for (const tr of w.traps) {
    const c = TRAPS[tr.kind], s = tr.area;
    if (c.slow) { // buz hep açıktır: vurmaz, yavaşlatır
      if (h.act !== 'dash' && touches(s, h.x, h.y, 0)) h.haste = 1 - (1 - c.slow) * (1 - (h.kit.direnc || 0));
      for (const e of w.enemies) if (grounded(e) && touches(s, e.x, e.y, 0)) e.haste = c.slow;
      continue;
    }
    if (asleep) { tr.state = 'idle'; tr.t = 0; continue; }
    tr.t += tr.state === 'idle' ? dt * (1 + (HUNT.trap - 1) * w.hunt) : dt;
    if (tr.state === 'idle') {
      if (tr.t < tr.wait) continue;
      if (c.plate && !(h.hp > 0 && h.act !== 'dash' && Math.hypot(h.x - s.x, h.y - s.y) < c.plate) && !w.enemies.some(e => grounded(e) && Math.hypot(e.x - s.x, e.y - s.y) < c.plate)) continue; // plaka basılana kadar bekler
      tr.state = 'warn'; tr.t = 0; tell(w, 'tuzak_uyari', tr.x, tr.y, { trap: tr.kind });
    } else if (tr.state === 'warn' && tr.t >= c.warn) {
      tr.state = 'live'; tr.t = 0; tr.blast++; tr.struck = {}; tell(w, 'tuzak', tr.x, tr.y, { trap: tr.kind, a: s.a || 0, r: s.r || c.len });
    }
    if (tr.state === 'live') { burn(w, tr); if (tr.t >= c.live) { tr.state = 'idle'; tr.t = 0; tr.wait = c.rest * (0.85 + 0.3 * w.random()); } }
  }
}
const NOTICE = 0.7; // uyarının bu payından önce rakip tuzağı fark etmez
/* Yürüyen rakip uyaran tuzaktan çekilir ama geç fark eder. Saldıran, itilen ve sersem olan çekilemez: onu orada tutmak senin işin.
 * Dönen: kaçış yönü veya null */
export function shun(w, e) {
  for (const tr of w.traps) {
    const s = tr.area;
    if (TRAPS[tr.kind].slow || tr.state === 'idle' || tr.state === 'warn' && tr.t < TRAPS[tr.kind].warn * NOTICE || reachOf(s, e.x, e.y) > e.r) continue;
    if (s.kind === 'disc') { const d = Math.hypot(e.x - s.x, e.y - s.y) || 1; return { x: (e.x - s.x) / d, y: (e.y - s.y) / d }; }
    const nx = -Math.sin(s.a), ny = Math.cos(s.a), side = lineDistance(s.x, s.y, s.x2, s.y2, e.x + nx, e.y + ny) >= lineDistance(s.x, s.y, s.x2, s.y2, e.x, e.y) ? 1 : -1;
    return { x: nx * side, y: ny * side };
  }
  return null;
}
