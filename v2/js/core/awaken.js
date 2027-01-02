/* ============================================================================
 * awaken.js — Uyanış Katmanı: 501'den sonra Kostüm Uyanışı, Rün Aşımı ve Kırık Yemin. Dördüncü sütun Demirci'nin kendisidir (forge.js).
 * Hiçbiri ham can veya saldırı satmaz; hepsi bir durumu derinleştirir. Darbeleri ortak ölçüyle (kit.base) büyür, savaşa takım ve hooks.js üzerinden girer.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { alive, breakGuard, hitEnemy, tell } from './combat.js';
import { activeCostume } from './costumes.js';
import { activeRunes, runeLock } from './runes.js';
import { ULTIS, activeUlti, stormReach, ultiLock } from './ulti.js';
import { FIELDS } from './fields.js';
import { afflict } from './status.js';
import { isComboFinisher } from './forge.js';
import { listen } from './hooks.js';
import { locale, percent, txt } from './i18n.js';

export const RANKS = 3;
export const RANK_AT = Object.freeze([500, 650, 800]); // kademenin açıldığı bölüm: yolun ikinci yarısı boyunca yeni bir şey kalır
/* Her sayının üç kademesi vardır. dmg: ortak ölçünün katı (forge.js → base) */
export const WAKE = Object.freeze({
  kizil: Object.freeze({ dmg: [0.3, 0.45, 0.6], poise: 6 }),
  gece: Object.freeze({ rest: [0.06, 0.1, 0.14] }),
  dag: Object.freeze({ trap: [0.2, 0.35, 0.5] }),
  simya: Object.freeze({ cool: [0.15, 0.25, 0.35] }),
  kaftan: Object.freeze({ recover: [0.2, 0.35, 0.5], pasif: [0.15, 0.25, 0.35] }),
  sur: Object.freeze({ safe: [0.1, 0.16, 0.22] }),
  /* iz: izin etkisinin katı • tetik: ikinci kademede açılan koşullu tetiğin gücü */
  asim: Object.freeze({ iz: [1.15, 1.3, 1.45], rest: 2.5, r: 130, kor: [0, 2.5, 4], ayaz: [0, 0.35, 0.55], simsek: [0, 0.35, 0.55], pas: [0, 0.35, 0.55], kul: [0, 2, 3.5] }),
  yemin: Object.freeze({ tempo: [1.12, 1.18, 1.25], erit: [0, 2, 3], after: 2.5 })
});
const at = (list, n) => (n > 0 ? list[Math.min(RANKS, n) - 1] : 0);
const sn = n => n.toLocaleString(locale(), { maximumFractionDigits: 2 }), pct = n => percent(sn(Math.round(n * 1000) / 10)), power = n => txt('awaken.power', { a: pct(n) }), brief = n => txt('embers.guc', { a: pct(n) });
const row = (id, ne, tam) => Object.freeze({ get ad() { return txt(`awaken.${id}.ad`); }, ne, tam });
/* Sütunlar. alan: kaydın neresinde durur • ne(k, kahraman): k. kademenin kısa etkisi (0–2) • tam: kuralın kendisi; kahraman seçilmediyse pasiften söz edilmez */
export const WAKES = Object.freeze({
  kostum: Object.freeze({
    get ad() { return txt('awaken.kostum.ad'); }, altin: Object.freeze([1400, 2800, 4900]), kirik: Object.freeze([6, 9, 14]), of: save => save.kostum.uyanis, own: (save, id) => save.kostum.seviye[id] > 0,
    liste: Object.freeze({
      kizil: row('kizil', k => txt('awaken.kostum.liste.kizil.ne', { a: brief(WAKE.kizil.dmg[k]) }), k => txt('awaken.kostum.liste.kizil.tam', { a: power(WAKE.kizil.dmg[k]) })),
      gece: row('gece', k => txt('awaken.kostum.liste.gece.ne', { a: pct(WAKE.gece.rest[k]) }), k => txt('awaken.kostum.liste.gece.tam', { a: pct(WAKE.gece.rest[k]) })),
      dag: row('dag', k => txt('awaken.kostum.liste.dag.ne', { a: pct(WAKE.dag.trap[k]) }), k => txt('awaken.kostum.liste.dag.tam', { a: pct(WAKE.dag.trap[k]) })),
      simya: row('simya', k => txt('awaken.kostum.liste.simya.ne', { a: pct(WAKE.simya.cool[k]) }), k => txt('awaken.kostum.liste.simya.tam', { a: pct(WAKE.simya.cool[k]) })),
      kaftan: row('kaftan', (k, hero) => txt('awaken.kostum.liste.kaftan.ne', { a: pct(WAKE.kaftan.recover[k]), b: hero ? txt('awaken.kostum.liste.kaftan.ne.2', { a: pct(WAKE.kaftan.pasif[k]) }) : '' }), (k, hero) => txt('awaken.kostum.liste.kaftan.tam', { a: pct(WAKE.kaftan.recover[k]), b: hero ? txt('awaken.kostum.liste.kaftan.tam.2', { a: pct(WAKE.kaftan.pasif[k]) }) : '' })),
      sur: row('sur', k => txt('awaken.kostum.liste.sur.ne', { a: sn(WAKE.sur.safe[k]) }), k => txt('awaken.kostum.liste.sur.tam', { a: sn(WAKE.sur.safe[k]) }))
    })
  }),
  run: Object.freeze({
    get ad() { return txt('awaken.run.ad'); }, altin: Object.freeze([1100, 2200, 4100]), kirik: Object.freeze([4, 7, 11]), of: save => save.runler.asim, own: (save, id) => !runeLock(save, id),
    liste: Object.freeze({
      kor: row('kor', k => txt('awaken.run.liste.kor.ne', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.kor.ne.2', { a: sn(WAKE.asim.kor[k]) }) : '' }), k => txt('awaken.run.liste.kor.tam', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.kor.tam.2', { a: sn(WAKE.asim.kor[k]) }) : '' })),
      ayaz: row('ayaz', k => txt('awaken.run.liste.ayaz.ne', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.ayaz.ne.2', { a: sn(WAKE.asim.ayaz[k]) }) : '' }), k => txt('awaken.run.liste.ayaz.tam', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.ayaz.tam.2', { a: sn(WAKE.asim.ayaz[k]) }) : '' })),
      simsek: row('simsek', k => txt('awaken.run.liste.simsek.ne', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.simsek.ne.2', { a: brief(WAKE.asim.simsek[k]) }) : '' }), k => txt('awaken.run.liste.simsek.tam', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.simsek.tam.2', { a: power(WAKE.asim.simsek[k]) }) : '' })),
      pas: row('pas', k => txt('awaken.run.liste.pas.ne', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.pas.ne.2', { a: brief(WAKE.asim.pas[k]) }) : '' }), k => txt('awaken.run.liste.pas.tam', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.pas.tam.2', { a: power(WAKE.asim.pas[k]) }) : '' })),
      kul: row('kul', k => txt('awaken.run.liste.kul.ne', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.kul.ne.2', { a: sn(WAKE.asim.kul[k]) }) : '' }), k => txt('awaken.run.liste.kul.tam', { a: pct(WAKE.asim.iz[k] - 1), b: k ? txt('awaken.run.liste.kul.tam.2', { a: sn(WAKE.asim.kul[k]) }) : '' }))
    })
  }),
  yemin: Object.freeze({
    get ad() { return txt('awaken.yemin.ad'); }, altin: Object.freeze([1400, 3000, 5500]), kirik: Object.freeze([6, 10, 15]), of: save => save.ulti.yemin, own: (save, id) => !ultiLock(save, id),
    liste: Object.freeze({
      firtina: row('firtina', k => vow(k, txt('awaken.yemin.liste.firtina.ne', { a: sn(WAKE.yemin.after) })), k => oath(k, txt('awaken.yemin.liste.firtina.2'), txt('awaken.yemin.liste.firtina.3', { a: sn(WAKE.yemin.after) }))),
      yargi: row('yargi', k => vow(k, txt('awaken.yemin.liste.yargi.ne')), k => oath(k, txt('awaken.yemin.liste.yargi.2'), txt('awaken.yemin.liste.yargi.3'))),
      siginak: row('siginak', k => vow(k, txt('awaken.yemin.liste.siginak.ne')), k => oath(k, txt('awaken.yemin.liste.siginak.2'), txt('awaken.yemin.liste.siginak.3')))
    })
  })
});
/* Üç kademe üç ayrı iş: tempo, zırh parçalama, sonrasında kalan etki. */
function oath(k, who, after) { return txt('awaken.oath', { a: pct(WAKE.yemin.tempo[k] - 1), b: k ? txt('awaken.oath.2', { who, b: sn(WAKE.yemin.erit[k]) }) : '', c: k > 1 ? ` ${after}` : '' }); }
function vow(k, after) { return txt('awaken.vow', { a: pct(WAKE.yemin.tempo[k] - 1), b: k ? txt('awaken.vow.2', { b: sn(WAKE.yemin.erit[k]) }) : '', c: k > 1 ? ` • ${after}` : '' }); }

/* ==================== KAYIT ==================== */
export const awakeOpen = save => save.hikaye.kitap === 2;
/* '' yükselir • 'son' • 'kitap' 500 geçilmedi • 'kilit' senin değil • 'yol' kademesi açılmadı • 'altin' | 'kirik' yetmiyor */
export function awakeBlocked(save, kol, id) {
  const w = WAKES[kol], n = w.of(save)[id];
  return !awakeOpen(save) ? 'kitap' : !w.own(save, id) ? 'kilit' : n >= RANKS ? 'son' : save.enBolum < RANK_AT[n] ? 'yol' : save.altin < w.altin[n] ? 'altin' : save.kirik < w.kirik[n] ? 'kirik' : '';
}
export function awaken(save, kol, id) {
  if (!Object.hasOwn(WAKES, kol) || !Object.hasOwn(WAKES[kol].liste, id) || awakeBlocked(save, kol, id)) return false;
  const w = WAKES[kol], n = w.of(save)[id]++; save.altin -= w.altin[n]; save.kirik -= w.kirik[n]; return true;
}
/* Kayıttan okur; yolu, kitabı ve sahipliği okunmuş kayda uygulanır. Yolun açmadığı kademe alınmaz. */
export function cleanAwake(save, raw) {
  const from = { kostum: raw.kostum?.uyanis, run: raw.runler?.asim, yemin: raw.ulti?.yemin }, open = awakeOpen(save) ? RANK_AT.filter(n => save.enBolum >= n).length : 0;
  for (const [kol, w] of Object.entries(WAKES)) for (const id of Object.keys(w.liste)) { const n = from[kol]?.[id]; w.of(save)[id] = Number.isInteger(n) && n > 0 && w.own(save, id) ? Math.min(open, n) : 0; }
}

/* ==================== TAKIMA İŞLEME ==================== */
/* Takılı olanların kademeleri takıma işlenir; yalnızca süreleri ve payları değiştirir. Hiçbiri yoksa takım aynen döner. */
export function awakened(kit, save) {
  if (!awakeOpen(save)) return kit;
  const { id } = activeCostume(save), suit = save.kostum.uyanis[id], runes = Object.fromEntries(Object.entries(save.runler.asim).filter(([el, n]) => n && kit.runes.includes(el))), vow = kit.ulti ? save.ulti.yemin[kit.ulti.id] : 0;
  if (!suit && !vow && !Object.keys(runes).length) return kit;
  const next = { ...kit, uyanis: { kostum: suit ? id : '', kademe: suit, asim: runes, yemin: vow } };
  if (Object.keys(runes).length) next.asim = Object.fromEntries(Object.entries(runes).map(([el, n]) => [el, at(WAKE.asim.iz, n)]));
  if (vow) next.ulti = { ...kit.ulti, tempo: at(WAKE.yemin.tempo, vow) };
  if (suit && id === 'gece') next.dash = { ...kit.dash, rest: kit.dash.rest * (1 - at(WAKE.gece.rest, suit)) };
  if (suit && id === 'dag') next.direnc = at(WAKE.dag.trap, suit);
  if (suit && id === 'simya') next.tepkimeAra = 1 - at(WAKE.simya.cool, suit);
  if (suit && id === 'kaftan') { next.spin = { ...kit.spin, recover: kit.spin.recover * (1 - at(WAKE.kaftan.recover, suit)) }; next.pasifGuc = 1 + at(WAKE.kaftan.pasif, suit); }
  return next;
}

/* Savaşa götürülen kaç parça uyanmış: giyili kostüm, takılı rünler, seçili ulti */
export function wokenOf(save) {
  const { kostum, asim, yemin } = awakened({ runes: activeRunes(save), ulti: activeUlti(save) }, save).uyanis || { asim: {} };
  return (kostum ? 1 : 0) + Object.keys(asim).length + (yemin ? 1 : 0);
}

/* ==================== SAVAŞ ==================== */
const show = (w, id, x, y, data) => tell(w, 'uyanis', x, y, { id, ...data });
/* Uyanışın darbesi kritik, rün, kostüm ve ulti dolumu tetiklemez. */
function strike(w, e, dmg, poise, from) { const { base } = w.hero.kit; return hitEnemy(w, e, { dmg: dmg * base.dmg, poise: poise * base.poise / HERO.swing[0].poise, push: 0, x: from.x, y: from.y, kind: 'uyanis', heavy: false, through: true }); }
const near = (w, o, r, skip) => w.enemies.filter(e => e !== skip && alive(e) && Math.hypot(e.x - o.x, e.y - o.y) < r + e.r);
const closing = (w, n) => n.kind === 'vur' && isComboFinisher(w.hero.kit, n.step);
/* Her savaş kendi sayacını tutar; n: kademe (1–3) */
const HOOKS = {
  kizil: n => ({ isabet(w, e) { const f = e.foe; if (!closing(w, e) || !alive(f) || f.state !== 'stagger' && f.state !== 'recover') return; show(w, 'kizil', f.x, f.y); strike(w, f, at(WAKE.kizil.dmg, n) * w.hero.kit.pay.bitis, WAKE.kizil.poise, w.hero); } }),
  sur: n => ({ yara(w) { const h = w.hero; if (h.hp > 0) h.safe += at(WAKE.sur.safe, n); } }),
  kor: n => ({ olum(w, e) { if (!e.foe.tags.kor) return; for (const f of near(w, e, WAKE.asim.r, e.foe)) if (!f.tags.kor) { if (!f.tags[f.sign]) f.sign = 'kor'; afflict(f, 'kor', at(WAKE.asim.kor, n)); } show(w, 'kor', e.x, e.y, { r: WAKE.asim.r }); } }),
  ayaz: n => ({ isabet(w, e) { const f = e.foe; if (!closing(w, e) || !alive(f) || !f.tags.ayaz || w.time - f.iced < WAKE.asim.rest) return; f.iced = w.time; afflict(f, 'donuk', at(WAKE.asim.ayaz, n)); show(w, 'ayaz', f.x, f.y); } }),
  simsek: n => ({ isabet(w, e) { const f = e.foe; if (!e.crit || !f.tags.simsek) return; const to = near(w, f, WAKE.asim.r, f)[0]; if (!to) return; show(w, 'simsek', f.x, f.y, { to: [to.x, to.y] }); strike(w, to, at(WAKE.asim.simsek, n) * e.pay, 8, f); } }),
  pas(n) { const land = (w, e) => { const f = e.foe; if (!closing(w, e) || !alive(f) || !f.tags.pas) return; breakGuard(w, f); show(w, 'pas', f.x, f.y); strike(w, f, at(WAKE.asim.pas, n) * w.hero.kit.pay.bitis, 6, w.hero); }; return { isabet: land, blok: land }; },
  kul: n => ({ kusursuz(w) { const list = near(w, w.hero, WAKE.asim.r * 1.6).filter(f => f.tags.kul); if (!list.length) return; for (const f of list) afflict(f, 'curuk', at(WAKE.asim.kul, n)); show(w, 'kul', w.hero.x, w.hero.y); } }),
  yemin(n, id) {
    const melt = (w, f) => { if (n > 1 && alive(f)) { breakGuard(w, f); afflict(f, 'erimis', at(WAKE.yemin.erit, n)); } };
    return {
      isabet(w, e) { if (e.kind === id) melt(w, e.foe); },
      ulti(w) {
        const h = w.hero; if (n > 1) show(w, 'yemin', h.x, h.y, { r: id === 'firtina' ? stormReach(h.kit) : FIELDS.siginak.r });
        if (id === 'siginak') for (const f of near(w, h, FIELDS.siginak.r)) { melt(w, f); if (n > 2) afflict(f, 'curuk', 4); }
        if (n < 3) return;
        if (id === 'firtina') h.surge = Math.max(h.surge, ULTIS.firtina.live + WAKE.yemin.after);
        if (id === 'yargi') { h.dashRest = 0; h.spare = 1; h.spinRest = Math.max(0, h.spinRest - 1); }
      }
    };
  }
};
export function joinAwake(w) {
  const { uyanis, ulti } = w.hero.kit; if (!uyanis) return;
  if (uyanis.kostum && HOOKS[uyanis.kostum]) listen(w, HOOKS[uyanis.kostum](uyanis.kademe));
  for (const [el, n] of Object.entries(uyanis.asim)) if (n > 1) listen(w, HOOKS[el](n));
  if (uyanis.yemin) listen(w, HOOKS.yemin(uyanis.yemin, ulti.id));
}
