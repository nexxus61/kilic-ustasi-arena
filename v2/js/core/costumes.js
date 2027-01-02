/* ============================================================================
 * costumes.js — Kostümler: altı oynayış, eşit güç. Kostüm hazır sayıları büyütmez, bir hamleyi ödüllendirir: zincirin son savuruşu,
 * kusursuz kaçınma, denge, tepkime, DÖN veya kalkan. Kırık ile açılır ve güçlenir. Savaşa yalnızca hooks.js üzerinden bağlanır;
 * can ve kalkan combat.js'in tavanlarından geçer, yürüyüş hızına hiçbiri dokunmaz.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { lineDistance } from './geometry.js';
import { alive, guardUp, hitEnemy, tell } from './combat.js';
import { ELEMENTS, TRAP_RUNE, imbue } from './runes.js';
import { listen, recall } from './hooks.js';
import { isComboFinisher } from './forge.js';
import { passed } from './unlock.js';
import { locale, percent, txt } from './i18n.js';

/* dmg: ortak ölçünün katı (forge.js → base) • poise: Balçak ile büyür • from: arkandakine değmesin diye önünde başlar • time, rest: sn • Hepsi birinci basamağın sayılarıdır; basamak yalnızca güç katını büyütür */
export const GUISE = Object.freeze({
  kizil: Object.freeze({ from: 36, len: 250, half: 46, dmg: 0.95, poise: 8, push: 120 }),
  gece: Object.freeze({ wide: 0.06, time: 2.6, dmg: 0.55, poise: 4, push: 0 }),
  dag: Object.freeze({ crush: 1.1, r: 120, rest: 0.4, dmg: 0.7, poise: 12, push: 200 }),
  simya: Object.freeze({ every: 5, dmg: 0.4, poise: 6, push: 40 }),
  kaftan: Object.freeze({ time: 0.35, dmg: 0.8, poise: 6, push: 0 }),
  sur: Object.freeze({ ward: 0.005, most: 0.08, r: 135, dmg: 1.6, poise: 30, push: 320 })
});
const sn = n => n.toLocaleString(locale()), pct = n => percent(sn(Math.round(n * 1000) / 10)), share = (ad, n) => txt('costumes.share', { ad, b: txt('embers.guc', { a: percent(Math.round(n * 100)) }) });
/* perde: bossu bu kostümü açan perde; sırayla gelirler ki her birini denemeye vakit olsun • tarz: hangi oynayışı ödüllendirir • ne: ne yaptığı • guc(k): bu güçteki sayısı */
export const COSTUMES = Object.freeze({
  kizil: Object.freeze({ perde: 0, get ad() { return txt('costumes.kizil.ad'); }, get tarz() { return txt('costumes.kizil.tarz'); }, get ne() { return txt('costumes.kizil.ne'); }, get tam() { return txt('costumes.kizil.tam'); }, guc: k => share(txt('costumes.kizil.guc'), GUISE.kizil.dmg * k) }),
  gece: Object.freeze({ perde: 2, get ad() { return txt('costumes.gece.ad'); }, get tarz() { return txt('costumes.gece.tarz'); }, get ne() { return txt('costumes.gece.ne', { a: sn(GUISE.gece.time) }); }, get tam() { return txt('costumes.gece.tam', { a: sn(GUISE.gece.time) }); }, guc: k => share(txt('costumes.gece.guc'), GUISE.gece.dmg * k) }),
  dag: Object.freeze({ perde: 4, get ad() { return txt('costumes.dag.ad'); }, get tarz() { return txt('costumes.dag.tarz'); }, get ne() { return txt('costumes.dag.ne', { a: pct(GUISE.dag.crush - 1) }); }, get tam() { return txt('costumes.dag.tam', { a: pct(GUISE.dag.crush - 1) }); }, guc: k => share(txt('costumes.dag.guc'), GUISE.dag.dmg * k) }),
  simya: Object.freeze({ perde: 6, get ad() { return txt('costumes.simya.ad'); }, get tarz() { return txt('costumes.simya.tarz'); }, get ne() { return txt('costumes.simya.ne', { a: GUISE.simya.every }); }, get tam() { return txt('costumes.simya.tam', { a: GUISE.simya.every }); }, guc: k => share(txt('costumes.simya.guc'), GUISE.simya.dmg * k) }),
  kaftan: Object.freeze({ perde: 8, get ad() { return txt('costumes.kaftan.ad'); }, get tarz() { return txt('costumes.kaftan.tarz'); }, get ne() { return txt('costumes.kaftan.ne', { a: sn(GUISE.kaftan.time) }); }, get tam() { return txt('costumes.kaftan.tam', { a: sn(GUISE.kaftan.time) }); }, guc: k => share(txt('costumes.kaftan.guc'), GUISE.kaftan.dmg * k) }),
  sur: Object.freeze({ perde: 10, get ad() { return txt('costumes.sur.ad'); }, get tarz() { return txt('costumes.sur.tarz'); }, get ne() { return txt('costumes.sur.ne', { a: pct(GUISE.sur.most) }); }, get tam() { return txt('costumes.sur.tam', { a: pct(GUISE.sur.most) }); }, guc: k => share(txt('costumes.sur.guc'), GUISE.sur.dmg * k) })
});
/* Bedeller Kırık'tır. Güçleri eşit olduğu için bedelleri de eşittir; ilki baştan senindir. */
/* price: açılış ve sonraki dört basamak • perde: basamağın açıldığı perde. Kostüm bir kez alınıp bitmez: Ayna'dan gelen Kırık yolun ilk yarısı boyunca onu büyütür. */
export const STEPS = Object.freeze({ max: 5, per: 0.3, price: Object.freeze([3, 4, 5, 6, 8]), perde: Object.freeze([0, 0, 0, 20, 35]) });
export const FIRST = 'kizil';

/* ==================== KAYIT ==================== */
/* gorunum: kozmetik yuvası (outfits.js) { giyili: kozmetik kostüm, onde: güç kostümünden sonra mı giyildi, sabit: sabitlenen görünüş } */
export const freshCostumes = () => ({ secili: FIRST, gorunum: { giyili: '', onde: false, sabit: '' }, seviye: Object.fromEntries(Object.keys(COSTUMES).map(id => [id, id === FIRST ? 1 : 0])), uyanis: Object.fromEntries(Object.keys(COSTUMES).map(id => [id, 0])) }); // seviye 0: senin değil • uyanis: Kostüm Uyanışı'nın kademesi (awaken.js)
export const isCostume = id => typeof id === 'string' && Object.hasOwn(COSTUMES, id);
export const costumePower = level => 1 + (Math.max(1, level) - 1) * STEPS.per;
/* Sıradaki basamağı açan perde. Kostümün kendi perdesi yalnızca açılışta sorulur: eskiden açılmış kostüm senin kalır ve güçlenmeye devam eder. */
export const costumeAct = (save, id) => { const n = save.kostum.seviye[id]; return n ? STEPS.perde[n] || 0 : COSTUMES[id].perde; };
/* Dönen: '' alınır veya güçlenir • 'son' en üst basamakta • 'yol' perdesi geçilmedi • 'kirik' yetmiyor */
export function costumeBlocked(save, id) { const n = save.kostum.seviye[id]; return n >= STEPS.max ? 'son' : passed(save) < costumeAct(save, id) ? 'yol' : save.kirik < STEPS.price[n] ? 'kirik' : ''; }
export function raiseCostume(save, id) { if (!isCostume(id) || costumeBlocked(save, id)) return false; save.kirik -= STEPS.price[save.kostum.seviye[id]++]; return true; }
export function wearCostume(save, id) { if (!isCostume(id) || !save.kostum.seviye[id]) return false; save.kostum.secili = id; save.kostum.gorunum.onde = false; return true; } // son giyilen görünür; sabitlenmiş görünüş yerinde kalır
/* Savaşa giren kostüm: { id, power } */
export const activeCostume = save => { const { secili: id, seviye } = save.kostum; return { id, power: costumePower(seviye[id]) }; };

/* ==================== TAKIMA İŞLEME ==================== */
/* Yalnızca iki kostüm takımın sayısına dokunur: Gece Kuşağı'nın kusursuz aralığı ve Dağ Kürkü'nün denge kırışı. */
export const crushOf = kit => (kit.costume?.id === 'dag' ? GUISE.dag.crush : 1);
export function dressed(kit, costume) {
  const next = { ...kit, costume, look: { ...kit.look, costume: costume.id } }, crush = crushOf(next);
  if (crush > 1) { next.base = { ...kit.base, poise: kit.base.poise * crush }; next.swing = kit.swing.map(s => ({ ...s, poise: s.poise * crush })); next.spin = { ...kit.spin, poise: kit.spin.poise * crush }; }
  if (costume.id === 'gece') { const perfect = kit.dash.perfect + GUISE.gece.wide; next.dash = { ...kit.dash, perfect, safe: Math.max(kit.dash.safe, perfect) }; }
  return next;
}

/* ==================== SAVAŞ ==================== */
/* Kostümün darbesi takımın gücüyle büyür; kritik, rün ve ulti dolumu tetiklemez. from: itişin geldiği yer • pay: haberin payı (forge.js → kitOf) */
function strike(w, e, c, from, through, pay = 1) {
  const { base, costume } = w.hero.kit;
  return hitEnemy(w, e, { dmg: c.dmg * costume.power * pay * base.dmg, poise: c.poise * costume.power * pay * base.poise / HERO.swing[0].poise, push: c.push, x: from.x, y: from.y, kind: 'kostum', heavy: false, through });
}
/* Yerden yayılan darbe: kalkan tutmaz. */
function shock(w, x, y, c) {
  for (const e of w.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < c.r + e.r) strike(w, e, c, { x, y }, true);
}
const show = (w, x, y, data) => tell(w, 'kostum', x, y, { id: w.hero.kit.costume.id, ...data });
/* Her savaş kendi sayacını tutar. hero.guise: kostümün saati (Gece'nin avı, Dağ'ın dinlenmesi) */
const HOOKS = {
  kizil(w) {
    const m = recall(w, 'kizil', { last: -1 }), c = GUISE.kizil;
    const wave = (w, n) => {
      const h = w.hero; if (n.kind !== 'vur' || !isComboFinisher(h.kit, h.step) || m.last === h.strike) return; m.last = h.strike;
      const dx = Math.cos(h.aim), dy = Math.sin(h.aim), x = h.x + dx * c.len, y = h.y + dy * c.len; show(w, h.x, h.y, { a: h.aim, len: c.len });
      for (const e of w.enemies) if (alive(e) && lineDistance(h.x + dx * c.from, h.y + dy * c.from, x, y, e.x, e.y) < c.half + e.r) strike(w, e, c, h, false, h.kit.pay.bitis);
    };
    return { isabet: wave, blok: wave, olum: wave };
  },
  gece() {
    const c = GUISE.gece;
    return {
      kusursuz(w) { w.hero.guise = c.time * w.hero.kit.costume.power; show(w, w.hero.x, w.hero.y, {}); },
      isabet(w, n) { if (w.hero.guise > 0 && (n.kind === 'vur' || n.kind === 'don') && alive(n.foe)) strike(w, n.foe, c, w.hero, false, n.pay); }
    };
  },
  dag() {
    const c = GUISE.dag;
    return { sersem(w, n) { const h = w.hero; if (h.guise > 0) return; h.guise = c.rest; show(w, n.x, n.y, { r: c.r }); shock(w, n.x, n.y, c); } }; // rest: sarsıntının sersemlettiği yeniden sarsmaz
  },
  simya(w) {
    const m = recall(w, 'simya', { hits: 0, next: 0 }), c = GUISE.simya, bottles = Object.keys(ELEMENTS);
    const pour = (w, n) => {
      if (n.kind !== 'vur' || (m.hits += n.pay) < c.every - 1e-9) return;
      m.hits -= c.every; if (!alive(n.foe)) return;
      if (n.foe.sign === bottles[m.next]) m.next = (m.next + 1) % bottles.length; // aynı element tepkime vermez
      const el = bottles[m.next]; m.next = (m.next + 1) % bottles.length; show(w, n.foe.x, n.foe.y, { el }); imbue(w, n.foe, el);
    };
    return {
      isabet(w, n) { pour(w, n); if (n.kind === 'tuzak' && !w.hero.kit.runes.some(Boolean)) imbue(w, n.foe, TRAP_RUNE[n.trap]); }, blok: pour,
      tepkime(w, n) { if (alive(n.foe)) strike(w, n.foe, c, w.hero, true); }
    };
  },
  kaftan() {
    const c = GUISE.kaftan;
    return {
      isabet(w, n) { const h = w.hero; if (n.kind === 'vur') h.spinRest = Math.max(0, h.spinRest - c.time * n.pay); else if (n.kind === 'don' && alive(n.foe)) strike(w, n.foe, c, h, false, n.pay); },
      don(w) { w.hero.reap = true; show(w, w.hero.x, w.hero.y, {}); }
    };
  },
  sur() {
    const c = GUISE.sur;
    return {
      isabet(w, n) { const h = w.hero; if (n.kind === 'vur' || n.kind === 'don') guardUp(w, Math.min(c.ward * n.pay, Math.max(0, c.most - h.shield / h.hpMax))); },
      yara(w, n) { if (!(n.held > 0) || w.hero.hp <= 0) return; show(w, w.hero.x, w.hero.y, { r: c.r }); shock(w, w.hero.x, w.hero.y, c); }
    };
  }
};
export function joinCostume(w) { const { costume } = w.hero.kit; if (costume) listen(w, HOOKS[costume.id](w)); }
