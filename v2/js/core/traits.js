/* ============================================================================
 * traits.js — Nitelikler: ilk çağdan sonra bazı rakipler bir huyla gelir. Sayısını değil davranışını değiştirir; başının üstündeki
 * işaretten okunur. Hiçbir nitelik uyarıyı kısaltmaz ve hiçbiri boss'a gelmez. Kimin nitelikli olduğu bölümden türer.
 * ==========================================================================*/
import { createRandom } from './geometry.js';
import { laySeal } from './ground.js';

/* from: ilk çıktığı bölüm • speed: yürüyüşü • hp, poise, push: canı, dengesi ve itilişi • rest: bekleyişi • at: canı bu paya inince • time: öfkesinin süresi (sn) */
export const TRAITS = Object.freeze({
  cevik: Object.freeze({ ad: 'Çevik', from: 101, speed: 1.22, hp: 0.86, ne: 'Hızlı yürür ama cılızdır. Bırak o sana gelsin.' }),
  demir: Object.freeze({ ad: 'Demir', from: 151, speed: 0.92, poise: 1.8, push: 0.5, ne: 'Geç sersemler ve zor itilir. Dengesini DÖN ile kır.' }),
  ofkeli: Object.freeze({ ad: 'Öfkeli', from: 251, speed: 1.15, rest: 0.5, at: 0.5, ne: 'Canı yarıya inince sık saldırır. Başladığın işi bitir.' }),
  siperli: Object.freeze({ ad: 'Siperli', from: 351, ne: 'Yediği ilk darbe işlemez. Siperini hafif bir savuruşla düşür.' }),
  ikili: Object.freeze({ ad: 'İki Vuruşlu', from: 451, ne: 'Saldırısını hemen yineler. İkincisinden sonra vur.' }),
  kindar: Object.freeze({ ad: 'Kindar', from: 551, speed: 1.35, time: 3, ne: 'Yoldaşı düşünce hemen saldırır. Önce onu indir.' }),
  muhurlu: Object.freeze({ ad: 'Mühürlü', from: 801, muhur: Object.freeze({ r: 76, warn: 1, live: 0.12, dmg: 14 }), ne: 'Düştüğü yer patlar, yoldaşlarını da yakar. Son vuruşu yap ve çekil.' })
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
