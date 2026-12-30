/* ============================================================================
 * runes.js — Rünler: üç yuva (savuruşlar ve DÖN), beş element, on tepkime. Savuruş rakipte iz bırakır; ize başka element değince
 * iz tükenir ve tepkime olur. Tuzaklar da element taşır. Savaşa yalnızca hooks.js üzerinden bağlanır.
 * ==========================================================================*/
import { HERO, TRAPS } from './tuning.js';
import { touches } from './geometry.js';
import { alive, breakGuard, hitEnemy, setState, tell } from './combat.js';
import { afflict } from './status.js';
import { layField } from './fields.js';
import { listen } from './hooks.js';
import { lockOf, passed } from './unlock.js';

/* perde: geçilince açılır • altin: bedeli */
export const ELEMENTS = Object.freeze({
  kor: Object.freeze({ ad: 'Kor', ne: 'İzi yakar: rakip birkaç saniye can verir.', perde: 1, altin: 0 }),
  ayaz: Object.freeze({ ad: 'Ayaz', ne: 'İzi üşütür: rakip ağırlaşır.', perde: 2, altin: 60 }),
  simsek: Object.freeze({ ad: 'Şimşek', ne: 'İzi sarsar: rakibin dengesi daha çabuk bozulur.', perde: 3, altin: 90 }),
  pas: Object.freeze({ ad: 'Pas', ne: 'İzi aşındırır: rakip daha çok hasar alır.', perde: 4, altin: 120 }),
  kul: Object.freeze({ ad: 'Kül', ne: 'İzi köreltir: rakip daha hafif vurur.', perde: 5, altin: 150 })
});
export const SLOTS = Object.freeze([1, 2, 4]);                                                    // yuvanın açıldığı perde • üçüncüsü DÖN'e de işler
export const TRAP_RUNE = Object.freeze({ ates: 'kor', buz: 'ayaz', yildirim: 'simsek', diken: 'pas' }); // tuzağın elementi
export const MARK = 4, COOL = 1.1;                                                                 // izin ömrü • aynı rakipte iki tepkime arası
/* dmg: ortak ölçünün katı (forge.js → base) • poise: Balçak ile büyür • r: yayıldığı alan • time: süresi. Her biri düz hasar değil, ayrı bir iş yapar. */
export const REACTIONS = Object.freeze({
  buhar: Object.freeze({ ad: 'Buhar', of: ['kor', 'ayaz'], ne: 'Patlar ve çevredekileri savurur.', r: 125, dmg: 0.8, poise: 14, push: 330 }),
  kivilcim: Object.freeze({ ad: 'Kıvılcım', of: ['kor', 'simsek'], ne: 'En yakın iki rakibe sıçrar, onlara Kor izi bırakır.', r: 230, dmg: 0.9, poise: 12, push: 40, jumps: 2 }),
  erime: Object.freeze({ ad: 'Erime', of: ['kor', 'pas'], ne: 'Kalkanı eritir. Rakip 4 saniye daha çok hasar alır.', time: 4 }),
  koz: Object.freeze({ ad: 'Köz', of: ['kor', 'kul'], ne: 'Yerde köz bırakır, üstünde duran rakip yanar.' }),
  kirilma: Object.freeze({ ad: 'Kırılma', of: ['ayaz', 'simsek'], ne: 'Dengeyi paramparça eder.', dmg: 0.5, poise: 52, push: 60 }),
  kiragi: Object.freeze({ ad: 'Kırağı', of: ['ayaz', 'pas'], ne: 'Rakip bir an donar, saldırısı bile durur.', time: 0.9 }),
  sis: Object.freeze({ ad: 'Sis', of: ['ayaz', 'kul'], ne: 'Çevredekiler seni yitirir: başlamış saldırıları boşa düşer.', r: 160, time: 1.1 }),
  miknatis: Object.freeze({ ad: 'Mıknatıs', of: ['simsek', 'pas'], ne: 'Çevredekileri bu rakibin yanına çeker.', r: 220, pull: 6.4 }),
  cakim: Object.freeze({ ad: 'Çakım', of: ['simsek', 'kul'], ne: 'ATIL hemen dolar, DÖN 1,2 saniye erken gelir.', time: 1.2 }),
  curume: Object.freeze({ ad: 'Çürüme', of: ['pas', 'kul'], ne: 'Çevredekiler 5 saniye çok daha hafif vurur.', r: 140, time: 5 })
});
const PAIR = Object.fromEntries(Object.entries(REACTIONS).map(([id, r]) => [[...r.of].sort().join(), id]));
export const reactionOf = (a, b) => PAIR[[a, b].sort().join()] || '';

/* ==================== KAYIT ==================== */
export const freshRunes = () => ({ acik: [], yuva: SLOTS.map(() => ''), asim: Object.fromEntries(Object.keys(ELEMENTS).map(id => [id, 0])) }); // asim: Rün Aşımı'nın kademesi (awaken.js)
export const isElement = id => typeof id === 'string' && Object.hasOwn(ELEMENTS, id);
export const runeLock = (save, id) => lockOf(save, ELEMENTS[id], id, save.runler.acik);
export const slotOpen = (save, i) => passed(save) >= SLOTS[i];
/* id: '' yuvayı boşaltır. Aynı element birden çok yuvaya takılabilir. */
export function setRune(save, i, id) {
  if (!(i in SLOTS) || !slotOpen(save, i) || id && (!isElement(id) || runeLock(save, id))) return false;
  save.runler.yuva[i] = id; return true;
}
export const activeRunes = save => save.runler.yuva.map((id, i) => (id && slotOpen(save, i) && !runeLock(save, id) ? id : ''));
/* Takılı rünlerin kendi aralarında verdiği tepkimeler. */
export const reachable = runes => Object.keys(REACTIONS).filter(id => REACTIONS[id].of.every(e => runes.includes(e)));

/* ==================== SAVAŞ ==================== */
/* Takımda rün yoksa hiç bağlanmaz: tuzağın elementi de o zaman uyur. */
export function joinRunes(w) {
  const { runes, yuva } = w.hero.kit; if (!runes.some(Boolean)) return;
  const touch = (_, n) => { const el = n.kind === 'vur' ? runes[yuva[n.step]] : n.kind === 'don' ? runes[2] : n.kind === 'tuzak' ? TRAP_RUNE[n.trap] : ''; if (el) imbue(w, n.foe, el); };
  listen(w, { isabet: touch, blok: touch }); // kalkana çarpan kılıç da iz bırakır
}
const onIce = (w, e) => w.traps.some(t => TRAPS[t.kind].slow && touches(t.area, e.x, e.y, 0));
/* Rakibe element değdi. Buzda duran rakip Ayaz izi taşıyor sayılır. */
export function imbue(w, e, el) {
  if (!alive(e)) return;
  const old = e.sign && e.tags[e.sign] && e.sign !== el ? e.sign : onIce(w, e) ? TRAP_RUNE.buz : '', id = old && !e.tags.yorgun ? reactionOf(old, el) : '';
  delete e.tags[e.sign];
  if (id) { e.sign = ''; react(w, e, id); } else { e.sign = el; afflict(e, el, MARK); }
}
export function react(w, e, id) {
  const { x, y } = e, c = REACTIONS[id];
  afflict(e, 'yorgun', COOL * (w.hero.kit.tepkimeAra || 1)); w.tally.reactions++;
  const to = DO[id](w, e, c) || null; // sıçradığı yerler
  tell(w, 'tepkime', x, y, { id, r: c.r || 0, to, foe: e });
}
const near = (w, e, r) => w.enemies.filter(f => alive(f) && Math.hypot(f.x - e.x, f.y - e.y) < r + f.r);
/* from: itişin geldiği yer. Vuruş takımın gücüyle büyür, kalkan tutmaz. */
function strike(w, e, c, from) {
  const { base } = w.hero.kit;
  hitEnemy(w, e, { dmg: c.dmg * base.dmg, poise: c.poise * base.poise / HERO.swing[0].poise, push: c.push, x: from.x, y: from.y, kind: 'tepkime', heavy: true, through: true });
}
const DO = {
  buhar(w, e, c) { const from = { x: e.x, y: e.y }; for (const f of near(w, e, c.r)) strike(w, f, c, f === e ? w.hero : from); },
  kivilcim(w, e, c) {
    const list = near(w, e, c.r).filter(f => f !== e).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, c.jumps);
    strike(w, e, c, w.hero);
    for (const f of list) { strike(w, f, c, e); if (alive(f)) { delete f.tags[f.sign]; f.sign = 'kor'; afflict(f, 'kor', MARK); } }
    return list.map(f => [f.x, f.y]);
  },
  erime(w, e, c) { breakGuard(w, e); afflict(e, 'erimis', c.time); },
  koz(w, e) { layField(w, 'koz', e.x, e.y); },
  kirilma(w, e, c) { strike(w, e, c, w.hero); },
  kiragi(w, e, c) { afflict(e, 'donuk', c.time); },
  /* Kilitlenmiş saldırı bozulmaz: uyarının beyazı hep doğru söyler. */
  sis(w, e, c) { for (const f of near(w, e, c.r)) { if (f.state === 'windup' && !f.locked) setState(f, 'roam'); f.rest = Math.max(f.rest, c.time * (f.cfg.boss ? 0.5 : 1)); } },
  miknatis(w, e, c) { const list = near(w, e, c.r).filter(f => f !== e && f.state !== 'strike'); for (const f of list) { const k = c.pull / f.cfg.mass; f.kx += (e.x - f.x) * k; f.ky += (e.y - f.y) * k; } return list.map(f => [f.x, f.y]); },
  cakim(w, e, c) { const h = w.hero; h.dashRest = 0; h.spare = 1; h.spinRest = Math.max(0, h.spinRest - c.time); },
  curume(w, e, c) { for (const f of near(w, e, c.r)) afflict(f, 'curuk', c.time); }
};
