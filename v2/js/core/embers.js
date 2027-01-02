/* ============================================================================
 * embers.js — Yasak Ocak: 501'den sonra kılıcın beş parçası Çatlak Özü ile kırılır. Kırılım düz güç vermez, bir durumu ödüllendirir;
 * düz güç Demirci'nin gittikçe daralan seviyelerindedir (forge.js). Savaşa yalnızca hooks.js üzerinden bağlanır; can ve kalkan
 * combat.js'in tavanlarından geçer, yürüyüş hızına hiçbiri dokunmaz.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { ACT, CURVES } from './road.js';
import { alive, guardUp, hitEnemy, kill, tell } from './combat.js';
import { listen, recall } from './hooks.js';
import { isComboFinisher } from './forge.js';
import { GOLD_CAP } from './unlock.js';
import { locale, percent, txt } from './i18n.js';

/* Her sayının üç kademesi vardır. dmg: ortak ölçünün katı (forge.js → base) (yanki: vuruşun kendisinin payı) */
export const EMBER = Object.freeze({
  infaz: Object.freeze({ foe: [0.1, 0.15, 0.2], boss: [0.03, 0.045, 0.06] }),
  yanki: Object.freeze({ share: [0.25, 0.35, 0.45] }),
  kivilcimli: Object.freeze({ ult: [0.012, 0.018, 0.025] }),
  sicrama: Object.freeze({ r: 190, dmg: [0.5, 0.7, 0.9], alone: 0.5 }),
  akis: Object.freeze({ time: [2, 3, 4], pace: 0.16 }),
  soluk: Object.freeze({ dash: [0.2, 0.3, 0.4] }),
  deprem: Object.freeze({ r: 130, rest: 0.4, poise: [10, 15, 20], dmg: [0.4, 0.6, 0.8] }),
  ezici: Object.freeze({ share: [0.14, 0.21, 0.28] }),
  sonkoz: Object.freeze({ at: 0.5, guard: [0.04, 0.06, 0.08] }),
  kulkabuk: Object.freeze({ r: 125, poise: 20, push: 280, dmg: [1, 1.5, 2] })
});
export const TIERS = 3, GATE = CURVES.gate; // ocak, yolun ikinci yarısıyla birlikte yanar
/* Bir kademenin bedeli. Öz yalnızca 501 sonrasının bosslarından gelir ve harcanan yer geri alınmaz; seçim ise bedava değişir. */
export const COST = Object.freeze({ oz: Object.freeze([1, 3, 8]), altin: Object.freeze([3000, 6500, 11000]), kirik: Object.freeze([0, 10, 20]) });
const pct = n => percent((Math.round(n * 1000) / 10).toLocaleString(locale())), sn = n => n.toLocaleString(locale()), cut = n => txt('embers.cut', { a: pct(n) }), power = n => txt('embers.guc', { a: pct(n) });
/* ne(k): k. kademenin kısa etkisi (0–2) • tam(k): kuralın kendisi */
const rule = (id, ne, tam) => Object.freeze({ id, get ad() { return txt(`embers.${id}.ad`); }, ne, tam });
export const EMBERS = Object.freeze({
  namlu: Object.freeze([rule('infaz', k => txt('embers.namlu.0.ne', { a: pct(EMBER.infaz.foe[k]), b: pct(EMBER.infaz.boss[k]) }), k => txt('embers.namlu.0.tam', { a: pct(EMBER.infaz.foe[k]), b: pct(EMBER.infaz.boss[k]) })), rule('yanki', k => txt('embers.namlu.1.ne', { a: pct(EMBER.yanki.share[k]) }), k => txt('embers.namlu.1.tam', { a: pct(EMBER.yanki.share[k]) }))]),
  agiz: Object.freeze([rule('kivilcimli', k => txt('embers.agiz.0.ne', { a: pct(EMBER.kivilcimli.ult[k]) }), k => txt('embers.agiz.0.tam', { a: pct(EMBER.kivilcimli.ult[k]) })), rule('sicrama', k => txt('embers.agiz.1.ne', { a: power(EMBER.sicrama.dmg[k]) }), k => txt('embers.agiz.1.tam', { a: cut(EMBER.sicrama.dmg[k]) }))]),
  kabza: Object.freeze([rule('akis', k => txt('embers.kabza.0.ne', { a: sn(EMBER.akis.time[k]), b: pct(EMBER.akis.pace) }), k => txt('embers.kabza.0.tam', { a: sn(EMBER.akis.time[k]), b: pct(EMBER.akis.pace) })), rule('soluk', k => txt('embers.kabza.1.ne', { a: sn(EMBER.soluk.dash[k]) }), k => txt('embers.kabza.1.tam', { a: sn(EMBER.soluk.dash[k]) }))]),
  balcak: Object.freeze([rule('deprem', k => txt('embers.balcak.0.ne', { a: power(EMBER.deprem.dmg[k]) }), k => txt('embers.balcak.0.tam', { a: cut(EMBER.deprem.dmg[k]) })), rule('ezici', k => txt('embers.balcak.1.ne', { a: pct(EMBER.ezici.share[k]) }), k => txt('embers.balcak.1.tam', { a: pct(EMBER.ezici.share[k]) }))]),
  zirh: Object.freeze([rule('sonkoz', k => txt('embers.zirh.0.ne', { a: pct(EMBER.sonkoz.guard[k]) }), k => txt('embers.zirh.0.tam', { a: pct(EMBER.sonkoz.guard[k]) })), rule('kulkabuk', k => txt('embers.zirh.1.ne', { a: power(EMBER.kulkabuk.dmg[k]) }), k => txt('embers.zirh.1.tam', { a: cut(EMBER.kulkabuk.dmg[k]) }))])
});
export const EMBER_PARTS = Object.freeze(Object.keys(EMBERS));

/* ==================== ÇATLAK ÖZÜ ==================== */
/* Öz kayda yazılmaz, yoldan hesaplanır: 501 sonrasında geçilen her perde bir, her büyük boss iki öz; 750'nin hesaplaşması iki öz daha. Böylece son kademe 1000'den önce kırılır, yolda da işe yarar. */
export const EXTRA = Object.freeze({ at: 750, oz: 2 });
export const shardsOf = enBolum => { const n = Math.max(0, Math.floor(enBolum / ACT) - GATE / ACT); return n + Math.floor(n / 5) + (enBolum >= EXTRA.at ? EXTRA.oz : 0); };
const paid = tier => COST.oz.slice(0, tier).reduce((a, b) => a + b, 0);
export const shardsSpent = k => EMBER_PARTS.reduce((sum, p) => sum + paid(k.kademe[p]), 0);
export const shardsLeft = save => shardsOf(save.enBolum) - shardsSpent(save.kirilim);
/* Ocağı bölüm sayısı değil İkinci Kitap yakar (story.js → crossGate, seeScene); ilk özünü 510'un bossu verir. Demirci'nin adı da ocakla değişir. */
export const emberOpen = save => save.hikaye.kitap === 2;
export const forgeName = save => (emberOpen(save) ? txt('embers.forgeName') : txt('embers.forgeName.2'));

/* ==================== KAYIT ==================== */
export const freshEmbers = () => ({ kademe: Object.fromEntries(EMBER_PARTS.map(p => [p, 0])), secim: Object.fromEntries(EMBER_PARTS.map(p => [p, ''])) });
export const isEmber = (part, id) => !!EMBERS[part]?.some(r => r.id === id);
/* '' kırılabilir • 'son' • 'oz' | 'altin' | 'kirik' yetmiyor */
export function emberBlocked(save, part) {
  const tier = save.kirilim.kademe[part];
  return tier >= TIERS ? 'son' : shardsLeft(save) < COST.oz[tier] ? 'oz' : save.altin < COST.altin[tier] ? 'altin' : save.kirik < COST.kirik[tier] ? 'kirik' : '';
}
export function forgeEmber(save, part) {
  if (!Object.hasOwn(EMBERS, part) || !emberOpen(save) || emberBlocked(save, part)) return false;
  const tier = save.kirilim.kademe[part]++; save.altin -= COST.altin[tier]; save.kirik -= COST.kirik[tier]; return true;
}
export function setEmber(save, part, id) { if (!isEmber(part, id) || !save.kirilim.kademe[part]) return false; save.kirilim.secim[part] = id; return true; }
/* Savaşa girenler: { kural: kademe }. Kırılmamış veya seçilmemiş parça hiçbir şey vermez. */
export const activeEmbers = save => Object.fromEntries(EMBER_PARTS.filter(p => save.kirilim.kademe[p] && save.kirilim.secim[p]).map(p => [save.kirilim.secim[p], save.kirilim.kademe[p]]));
/* Kayıttan okur: kazanılandan çok öz yazan kayıtta en yüksek kademe geri alınır, bedeli iade edilir; yetince durur. Seçim durur. */
export function cleanEmbers(save, raw) {
  const next = freshEmbers(), tiers = raw?.kademe, pick = raw?.secim;
  for (const p of EMBER_PARTS) { const n = tiers?.[p]; next.kademe[p] = Number.isInteger(n) && n > 0 ? Math.min(TIERS, n) : 0; if (isEmber(p, pick?.[p])) next.secim[p] = pick[p]; }
  while (shardsSpent(next) > shardsOf(save.enBolum)) {
    const top = EMBER_PARTS.reduce((a, b) => (next.kademe[b] >= next.kademe[a] ? b : a)), tier = --next.kademe[top];
    save.altin = Math.min(GOLD_CAP, save.altin + COST.altin[tier]); save.kirik = Math.min(GOLD_CAP, save.kirik + COST.kirik[tier]);
  }
  save.kirilim = next;
}

/* ==================== SAVAŞ ==================== */
/* Kırılımın darbesi takımın gücüyle büyür; kritik, rün, kostüm ve ulti dolumu tetiklemez. */
function burn(w, e, dmg, poise, push, from) {
  const { base } = w.hero.kit;
  return hitEnemy(w, e, { dmg, poise: poise * base.poise / HERO.swing[0].poise, push, x: from.x, y: from.y, kind: 'kirilim', heavy: false, through: true });
}
const flare = (w, id, x, y, data) => tell(w, 'kirilim', x, y, { id, ...data });
const near = (w, x, y, r, skip) => w.enemies.filter(e => e !== skip && alive(e) && Math.hypot(e.x - x, e.y - y) < r + e.r);
const swung = n => n.kind === 'vur' || n.kind === 'don';
/* Her savaş kendi sayacını tutar. k: kademenin sırası (0–2) */
const HOOKS = {
  infaz: k => ({ isabet(w, n) { const c = EMBER.infaz, e = n.foe; if (!swung(n) || !alive(e) || e.hp > e.hpMax * (e.cfg.boss ? c.boss : c.foe)[k]) return; flare(w, 'infaz', e.x, e.y); kill(w, e, 'kirilim'); } }),
  yanki: k => ({ isabet(w, n) { if (n.kind !== 'vur' || !isComboFinisher(w.hero.kit, n.step) || !alive(n.foe)) return; flare(w, 'yanki', n.foe.x, n.foe.y); burn(w, n.foe, n.dmg * EMBER.yanki.share[k] * w.hero.kit.pay.vurus, 0, 0, w.hero); } }),
  kivilcimli: k => ({ isabet(w, n) { const h = w.hero; if (n.crit && swung(n) && h.kit.ulti && h.ult < 1 && h.act !== 'ulti') h.ult = Math.min(0.999, h.ult + EMBER.kivilcimli.ult[k] * n.pay); } }), // son damlayı ulti.js doldurur ve haber verir
  sicrama: k => ({ isabet(w, n) {
    if (!n.crit || !swung(n)) return;
    const c = EMBER.sicrama, dmg = c.dmg[k] * w.hero.kit.base.dmg * n.pay, list = near(w, n.x, n.y, c.r, n.foe).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y)), e = list[0] || (alive(n.foe) ? n.foe : null);
    if (e) { flare(w, 'sicrama', n.x, n.y, { to: [e.x, e.y] }); burn(w, e, dmg * (list[0] ? 1 : c.alone), 6, 0, n); }
  } }),
  akis: k => ({ kusursuz(w) { w.hero.surge = EMBER.akis.time[k]; flare(w, 'akis', w.hero.x, w.hero.y); } }),
  soluk(k, w) { const m = recall(w, 'soluk', { last: -1 }); return { isabet(w, n) { const h = w.hero; if (n.kind !== 'vur' || !isComboFinisher(h.kit, n.step) || m.last === h.strike) return; m.last = h.strike; h.dashRest = Math.max(0, h.dashRest - EMBER.soluk.dash[k] * h.kit.pay.bitis); } }; },
  deprem(k, w) {
    const m = recall(w, 'deprem', { at: -9 }), c = EMBER.deprem;
    return { sersem(w, n) { if (w.time - m.at < c.rest) return; m.at = w.time; flare(w, 'deprem', n.x, n.y, { r: c.r }); for (const e of near(w, n.x, n.y, c.r, n.foe)) burn(w, e, c.dmg[k] * w.hero.kit.base.dmg, c.poise[k], 60, n); } }; // rest: sarsıntının sersemlettiği yeniden sarsmaz
  },
  ezici: k => ({ isabet(w, n) { if (swung(n) && n.foe.state === 'stagger') burn(w, n.foe, n.dmg * EMBER.ezici.share[k], 0, 0, w.hero); } }),
  sonkoz: k => ({ olum(w) { const h = w.hero, c = EMBER.sonkoz; if (h.hp > 0 && h.hp < h.hpMax * c.at && guardUp(w, c.guard[k]) > 0) flare(w, 'sonkoz', h.x, h.y); } }),
  kulkabuk: k => ({ yara(w) { const h = w.hero, c = EMBER.kulkabuk; if (h.hp <= 0) return; flare(w, 'kulkabuk', h.x, h.y, { r: c.r }); for (const e of near(w, h.x, h.y, c.r)) burn(w, e, c.dmg[k] * h.kit.base.dmg, c.poise, c.push, h); } })
};
export function joinEmbers(w) { for (const [id, tier] of Object.entries(w.hero.kit.embers || {})) listen(w, HOOKS[id](tier - 1, w)); }
