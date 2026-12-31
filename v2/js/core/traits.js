/* ============================================================================
 * traits.js — Nitelikler: ilk çağdan sonra bazı rakipler bir huyla gelir. Sayısını değil davranışını değiştirir; başının üstündeki
 * işaretten okunur. Hiçbir nitelik uyarıyı kısaltmaz ve hiçbiri boss'a gelmez. Kimin nitelikli olduğu bölümden türer.
 * ==========================================================================*/
import { createRandom } from './geometry.js';
import { laySeal } from './ground.js';
import { txt } from './i18n.js';

/* from: ilk çıktığı bölüm • speed: yürüyüşü • hp, poise, push: canı, dengesi ve itilişi • rest: bekleyişi • at: canı bu paya inince • time: öfkesinin süresi (sn) */
export const TRAITS = Object.freeze({
  cevik: Object.freeze({ get ad() { return txt('traits.cevik.ad'); }, from: 101, speed: 1.22, hp: 0.86, get ne() { return txt('traits.cevik.ne'); } }),
  demir: Object.freeze({ get ad() { return txt('traits.demir.ad'); }, from: 151, speed: 0.92, poise: 1.8, push: 0.5, get ne() { return txt('traits.demir.ne'); } }),
  ofkeli: Object.freeze({ get ad() { return txt('traits.ofkeli.ad'); }, from: 251, speed: 1.15, rest: 0.5, at: 0.5, get ne() { return txt('traits.ofkeli.ne'); } }),
  siperli: Object.freeze({ get ad() { return txt('traits.siperli.ad'); }, from: 351, get ne() { return txt('traits.siperli.ne'); } }),
  ikili: Object.freeze({ get ad() { return txt('traits.ikili.ad'); }, from: 451, get ne() { return txt('traits.ikili.ne'); } }),
  kindar: Object.freeze({ get ad() { return txt('traits.kindar.ad'); }, from: 551, speed: 1.35, time: 3, get ne() { return txt('traits.kindar.ne'); } }),
  muhurlu: Object.freeze({ get ad() { return txt('traits.muhurlu.ad'); }, from: 801, muhur: Object.freeze({ r: 76, warn: 1, live: 0.12, dmg: 14 }), get ne() { return txt('traits.muhurlu.ne'); } })
});
export const isTrait = id => Object.hasOwn(TRAITS, id);
/* share: odada nitelikli rakibin payı, [ilk, yolun sonunda] • pair: bu bölümden sonra bir odada iki ayrı nitelik • most: yürüyüşe eklenenlerin tavanı */
export const MARKS = Object.freeze({ share: Object.freeze([0.34, 0.6]), pair: 701, most: 1.35 });

/* Bölümün nitelikleri: perdede üç odadan ikisi. Yeni açılan nitelik ilk işaretli odada görünür. climb: tırmanışın payı (0–1) */
export function traitsAt(n, climb) {
  const room = (n - 1) % 10 + 1, first = n - room + 1, act = Math.ceil(n / 10), open = Object.keys(TRAITS).filter(id => TRAITS[id].from <= first);
  if (!open.length || room === 10 || (act + room) % 3 === 0) return { ids: [], share: 0 };
  const R = createRandom(act * 8191 + 5); for (let i = open.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [open[i], open[j]] = [open[j], open[i]]; }
  open.sort((a, b) => (TRAITS[b].from === first) - (TRAITS[a].from === first));
  const at = room - 1 - Math.floor((act + room) / 3) + Math.floor((act + 1) / 3), one = open[at % open.length], two = open[(at + 1) % open.length];
  return { ids: n >= MARKS.pair && two !== one ? [one, two] : [one], share: MARKS.share[0] + (MARKS.share[1] - MARKS.share[0]) * climb };
}
/* Dalgalarla aynı biçimde: her rakibin niteliği veya ''. */
export function markWaves(waves, { ids, share }) {
  let i = 0, k = 0;
  return waves.map(list => list.map(() => { const on = Math.floor(++i * share) > Math.floor((i - 1) * share); return on ? ids[k++ % ids.length] : ''; }));
}

/* ==================== SAVAŞTA ==================== */
export function wearTrait(e, id) {
  if (!isTrait(id)) return;
  const t = TRAITS[id]; e.trait = id; e.hp = e.hpMax *= t.hp || 1; e.poise = e.poiseMax *= t.poise || 1; e.ward = id === 'siperli';
}
/* mad: Öfkeli yaralandı • grudge: Kindar'ın kalan süresi • tempo: davulun payı */
export function paceOf(e) {
  const t = TRAITS[e.trait], on = !t ? 0 : t.at ? e.mad : t.time ? e.grudge > 0 : true;
  return Math.min(MARKS.most, (on ? t.speed || 1 : 1) * e.tempo);
}
export const restOf = e => (e.mad ? TRAITS.ofkeli.rest : 1);
export const pushOf = e => TRAITS[e.trait]?.push || 1;
/* Düşen: kindar yoldaşları hemen sıraya girer, mühürlüyse düştüğü yer uyarıp patlar. */
export function avenge(w, fallen) {
  if (fallen.trait === 'muhurlu') laySeal(w, fallen.x, fallen.y, { ...TRAITS.muhurlu.muhur, role: fallen.role, foe: true });
  for (const e of w.enemies) if (e !== fallen && e.trait === 'kindar' && e.state !== 'dead') { e.grudge = TRAITS.kindar.time; e.rest = Math.min(e.rest, 0); }
}
