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
import { txt } from './i18n.js';

/* perde: geçilince açılır • altin: bedeli */
export const ELEMENTS = Object.freeze({
  kor: Object.freeze({ get ad() { return txt('runes.kor.ad'); }, get ne() { return txt('runes.kor.ne'); }, get tam() { return txt('runes.kor.tam'); }, perde: 1, altin: 0 }),
  ayaz: Object.freeze({ get ad() { return txt('runes.ayaz.ad'); }, get ne() { return txt('runes.ayaz.ne'); }, get tam() { return txt('runes.ayaz.tam'); }, perde: 2, altin: 60 }),
  simsek: Object.freeze({ get ad() { return txt('runes.simsek.ad'); }, get ne() { return txt('runes.simsek.ne'); }, get tam() { return txt('runes.simsek.tam'); }, perde: 3, altin: 90 }),
  pas: Object.freeze({ get ad() { return txt('runes.pas.ad'); }, get ne() { return txt('runes.pas.ne'); }, get tam() { return txt('runes.pas.tam'); }, perde: 4, altin: 120 }),
  kul: Object.freeze({ get ad() { return txt('runes.kul.ad'); }, get ne() { return txt('runes.kul.ne'); }, get tam() { return txt('runes.kul.tam'); }, perde: 5, altin: 150 })
});
export const SLOTS = Object.freeze([1, 2, 4]);                                                    // yuvanın açıldığı perde • üçüncüsü DÖN'e de işler
export const TRAP_RUNE = Object.freeze({ ates: 'kor', buz: 'ayaz', yildirim: 'simsek', diken: 'pas' }); // tuzağın elementi
export const MARK = 4, COOL = 1.1;                                                                 // izin ömrü • aynı rakipte iki tepkime arası
/* dmg: ortak ölçünün katı (forge.js → base) • poise: Balçak ile büyür • r: yayıldığı alan • time: süresi. Her biri düz hasar değil, ayrı bir iş yapar. */
export const REACTIONS = Object.freeze({
  buhar: Object.freeze({ get ad() { return txt('runes.buhar.ad'); }, of: ['kor', 'ayaz'], get ne() { return txt('runes.buhar.ne'); }, get tam() { return txt('runes.buhar.tam'); }, r: 125, dmg: 0.8, poise: 14, push: 330 }),
  kivilcim: Object.freeze({ get ad() { return txt('runes.kivilcim.ad'); }, of: ['kor', 'simsek'], get ne() { return txt('runes.kivilcim.ne'); }, get tam() { return txt('runes.kivilcim.tam'); }, r: 230, dmg: 0.9, poise: 12, push: 40, jumps: 2 }),
  erime: Object.freeze({ get ad() { return txt('runes.erime.ad'); }, of: ['kor', 'pas'], get ne() { return txt('runes.erime.ne'); }, get tam() { return txt('runes.erime.tam'); }, time: 4 }),
  koz: Object.freeze({ get ad() { return txt('runes.koz.ad'); }, of: ['kor', 'kul'], get ne() { return txt('runes.koz.ne'); }, get tam() { return txt('runes.koz.tam'); } }),
  kirilma: Object.freeze({ get ad() { return txt('runes.kirilma.ad'); }, of: ['ayaz', 'simsek'], get ne() { return txt('runes.kirilma.ne'); }, get tam() { return txt('runes.kirilma.tam'); }, dmg: 0.5, poise: 52, push: 60 }),
  kiragi: Object.freeze({ get ad() { return txt('runes.kiragi.ad'); }, of: ['ayaz', 'pas'], get ne() { return txt('runes.kiragi.ne'); }, get tam() { return txt('runes.kiragi.tam'); }, time: 0.9 }),
  sis: Object.freeze({ get ad() { return txt('runes.sis.ad'); }, of: ['ayaz', 'kul'], get ne() { return txt('runes.sis.ne'); }, get tam() { return txt('runes.sis.tam'); }, r: 160, time: 1.1 }),
  miknatis: Object.freeze({ get ad() { return txt('runes.miknatis.ad'); }, of: ['simsek', 'pas'], get ne() { return txt('runes.miknatis.ne'); }, get tam() { return txt('runes.miknatis.tam'); }, r: 220, pull: 6.4 }),
  cakim: Object.freeze({ get ad() { return txt('runes.cakim.ad'); }, of: ['simsek', 'kul'], get ne() { return txt('runes.cakim.ne'); }, get tam() { return txt('runes.cakim.tam'); }, time: 1.2 }),
  curume: Object.freeze({ get ad() { return txt('runes.curume.ad'); }, of: ['pas', 'kul'], get ne() { return txt('runes.curume.ne'); }, get tam() { return txt('runes.curume.tam'); }, r: 140, time: 5 })
});
const PAIR = Object.fromEntries(Object.entries(REACTIONS).map(([id, r]) => [[...r.of].sort().join(), id]));
export const reactionOf = (a, b) => PAIR[[a, b].sort().join()] || '';

/* ==================== KAYIT ==================== */
export const freshRunes = () => ({ acik: [], yuva: SLOTS.map(() => ''), asim: Object.fromEntries(Object.keys(ELEMENTS).map(id => [id, 0])) }); // asim: Rün Aşımı'nın kademesi (awaken.js)
export const isElement = id => typeof id === 'string' && Object.hasOwn(ELEMENTS, id);
export const runeLock = (save, id) => lockOf(save, ELEMENTS[id], id, save.runler.acik);
export const slotOpen = (save, i) => passed(save) >= SLOTS[i];
/* id: '' yuvayı boşaltır. Bir element aynı anda tek yuvadadır: başka yuvada takılıysa buraya taşınır, buradaki onun yerine geçer. Kopyası olsaydı üç yuva tek rünle dolar, tepkime kurmanın anlamı kalmazdı. */
export function setRune(save, i, id) {
  if (!(i in SLOTS) || !slotOpen(save, i) || id && (!isElement(id) || runeLock(save, id))) return false;
  const { yuva } = save.runler, from = id ? yuva.indexOf(id) : -1; if (from >= 0) yuva[from] = yuva[i];
  yuva[i] = id; return true;
}
/* Yinelenen elementin yalnızca ilki sayılır: eski kayıtlardaki kopyalar açılırken böyle temizlenir. */
export const activeRunes = save => save.runler.yuva.map((id, i, all) => (id && all.indexOf(id) === i && slotOpen(save, i) && !runeLock(save, id) ? id : ''));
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
