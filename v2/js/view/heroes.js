/* ============================================================================
 * heroes.js — Alaz, Sera ve onların bedenini taşıyanlar: Ayna, 750'deki eski ortak, 1000'deki taçlı. Yüzler, saçlar, renkler ve
 * bedenlerin ölçüleri buradadır; giysiler garb.js'te, kılıçlar blades.js'te, iskelet rig.js'tedir.
 * ==========================================================================*/
import { EDGE, dark, disc, fine, form, ink, oval, pale, seam, stamp } from './kit.js';
import { GARB, armOf, legOf, paintFoot, runes } from './garb.js';
import { SWORD, bladeOf, sword } from './blades.js';
import { figure } from './rig.js';

export { bladeOf, sword };

/* ==================== RENKLER ==================== */
/* cape: örtü • lining: astar • body: giysi • trim: süs • metal: zırh • leather: deri • cloth: bacak • boot: çizme */
const ROBES = {
  kizil: { cape: '#a31a2b', lining: '#5f0e1b', body: '#3a2f3a', trim: '#dba04a', metal: '#6f6b7c', leather: '#5c3626', cloth: '#322935', boot: '#33262b' },
  gece: { cape: '#26356f', lining: '#141c44', body: '#20264a', trim: '#7fd4ff', metal: '#5c6a94', leather: '#2a2f58', cloth: '#1c2140', boot: '#1c2142' },
  dag: { cape: '#7c5433', lining: '#4a301c', body: '#5e4233', trim: '#e0cba6', metal: '#93816c', leather: '#472d1e', cloth: '#4b3729', boot: '#3a271c' },
  simya: { cape: '#2c6c52', lining: '#1b4636', body: '#b9a87c', trim: '#d9b368', metal: '#b98a45', leather: '#69472c', cloth: '#3f4a3c', boot: '#43301f' },
  kaftan: { cape: '#e4d8be', lining: '#8f3a34', body: '#d8c9a8', trim: '#cf9c3e', metal: '#d8b45e', leather: '#9a3f35', cloth: '#6f5a46', boot: '#6b3a2a' },
  sur: { cape: '#28549a', lining: '#1a3768', body: '#4a566e', trim: '#dfe8f4', metal: '#9fb0c8', leather: '#3a4664', cloth: '#39435a', boot: '#6b788f' },
  altinCatlak: { cape: '#2c2330', lining: '#1a141d', body: '#241d29', trim: '#e2b450', metal: '#3a3242', leather: '#4a3524', cloth: '#231c28', boot: '#35293a', glow: '#ffc040', core: '#fff4c4', rim: '#ffd98a' },
  kizilInfaz: { cape: '#7c0f1f', lining: '#43060f', body: '#201a22', trim: '#a8303c', metal: '#38333f', leather: '#2a2026', cloth: '#1f1a22', boot: '#2b252f', glow: '#ff3a4c', core: '#ffe0d8', rim: '#ff8a80' },
  obsidyenGardiyan: { cape: '#1e2740', lining: '#121829', body: '#1c2233', trim: '#8ea4c8', metal: '#38425c', leather: '#2b3247', cloth: '#1d2436', boot: '#333d56', glow: '#86b8ff', core: '#f0f7ff', rim: '#b8d4ff' },
  kulHiclik: { cape: '#4c4852', lining: '#78737f', body: '#2e2b34', trim: '#a8a3ae', metal: '#6a6572', leather: '#3a3334', cloth: '#2c2931', boot: '#35313a', glow: '#e8e2ee', core: '#ffffff', rim: '#d4ced9' },
  ortulu: { cape: '#2a2130', lining: '#170f1b', body: '#2c2733', trim: '#c08a3c', metal: '#514a5e', leather: '#2b2229', cloth: '#231d28', boot: '#2f2833', glow: '#ff4f5e', core: '#ffe2d4', rim: '#ff9a8a' },
  tacli: { cape: '#1b1426', lining: '#0e0915', body: '#1f1829', trim: '#d2a044', metal: '#352b45', leather: '#2a1f26', cloth: '#1d1626', boot: '#2f263c', glow: '#ff5a4c', core: '#ffe9c4', rim: '#ff9c7a' }
};
/* Kozmetik kostümler: üçü Mağaza'nın, üçü başarımın (core/outfits.js) */
Object.assign(ROBES, {
  kulGocebesi: { cape: '#8d8378', lining: '#4d4640', body: '#5d554e', trim: '#d8c6a4', metal: '#857a6c', leather: '#4a3b30', cloth: '#494340', boot: '#3b332e', glow: '#ffb27a', core: '#fff0dc', rim: '#e6d8c2' },
  sarayMuhafizi: { cape: '#2a1638', lining: '#170b20', body: '#232030', trim: '#c8963c', metal: '#4b4760', leather: '#2c2433', cloth: '#211d2c', boot: '#2f2a3e', glow: '#ffcf6a', core: '#fff3cf', rim: '#d9b878' },
  ayDuellocusu: { cape: '#22356a', lining: '#aebfe0', body: '#1d2a50', trim: '#dfe9fa', metal: '#a9bbdc', leather: '#2b3a66', cloth: '#1b2546', boot: '#26345c', glow: '#a8d4ff', core: '#ffffff', rim: '#dcebff' },
  akYemin: { cape: '#f3f0ea', lining: '#d2a24c', body: '#c6cdd8', trim: '#e2ad45', metal: '#edf1f6', leather: '#8b6b46', cloth: '#9aa3b2', boot: '#7d8594', glow: '#ffe6a0', core: '#ffffff', rim: '#fff4d6' },
  sircaZirh: { cape: '#1f4a57', lining: '#0f2730', body: '#1b323c', trim: '#c4f0f6', metal: '#86bccb', leather: '#23424d', cloth: '#1a2f38', boot: '#2b4c59', glow: '#a6f0ff', core: '#ffffff', rim: '#dcfaff' },
  devAvcisi: { cape: '#43352a', lining: '#271d16', body: '#54433a', trim: '#ded3ba', metal: '#8b8478', leather: '#74402a', cloth: '#3c3129', boot: '#33271f', glow: '#ffb35c', core: '#fff0d0', rim: '#f0d8ae' }
});
ROBES.yuz = ROBES.ortulu; ROBES.yenik = ROBES.tacli;
const FACED = new Set(['ortulu', 'tacli', 'yuz', 'yenik']);
const FLESH = {
  alaz: { skin: '#d99c74', hair: '#2f2024', streak: '#ff8a34', iris: '#ffb347', glove: '#4a2f28', glow: '#ff8a34', core: '#ffe6b0', rim: '#ffb884' },
  sera: { skin: '#f0cfbe', hair: '#d5deeb', streak: '#8fa8c8', iris: '#5cc8e5', glove: '#33456b', glow: '#74d4f4', core: '#f2fcff', rim: '#d4ecff' }
};
/* Kızıl Pelerin ikisinin de ilk giysisidir; altındaki bedeni kendi rengini taşır: Alaz kor ve kömür, Sera ay gümüşü ve lacivert. */
const OWN = { sera: { kizil: { body: '#2c3b66', trim: '#cddae8', metal: '#a9bbd2', leather: '#26325a', cloth: '#27325a', boot: '#2f3d68' } } };
const METAL = [null, '#c99a45', '#6fb2dc']; // zırhın Demirci'deki üç hâli; ilki giysinin kendi metalidir
const RUNE = { kizil: '#ff7a3c', gece: '#6fd0ff', dag: '#ffc46a', simya: '#7cf0b4', kaftan: '#ffe07a', sur: '#a8d0ff' }; // uyanan kostümün damar rengi
const GLASSY = [26, 17, 54], GLOW = [222, 208, 255];
/* Ayna sen değildir: aynı beden, aynı giysi, dumanlı mor sırça. Parlaklık korunur, renk değişir. */
const glass = c => { const v = parseInt(c.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255, l = Math.min(1, (r * 0.3 + g * 0.59 + b * 0.11) / 235); return `#${[r, g, b].map((q, i) => Math.round((GLASSY[i] + (GLOW[i] - GLASSY[i]) * l) * 0.84 + q * 0.16).toString(16).padStart(2, '0')).join('')}`; };
const looks = new Map();
/* kim: 'alaz' | 'sera' • tarz: kostüm ya da Son Mühür zırhı • zirh: 0–2 • bakis: '' kendisi, 'ayna', 'ortulu', 'tacli', örtüsü ve tacı düşünce 'yuz', 'yenik' • uyanis: 0–3. Aynı istek aynı nesneyi döndürür: hazır parça buna bağlıdır. */
export function lookOf(kim, tarz, zirh = 0, bakis = '', uyanis = 0) {
  const who = FLESH[kim] ? kim : 'alaz', robe = FACED.has(bakis) ? bakis : ROBES[tarz] ? tarz : 'kizil', key = `${who}|${robe}|${zirh}|${bakis}|${uyanis}`; let pal = looks.get(key);
  if (!pal) {
    const own = ROBES[robe], base = { ...FLESH[who], ...own, ...OWN[who]?.[robe] }; if (METAL[zirh] && !bakis && !GARB[robe].prestij) base.metal = METAL[zirh];
    if (bakis === 'ayna') { for (const k in base) if (/^#[0-9a-f]{6}$/i.test(base[k])) base[k] = glass(base[k]); base.iris = '#ffffff'; base.glow = '#b48cff'; base.core = '#ffffff'; base.rim = '#e6d8ff'; }
    if (robe === 'altinCatlak' && bakis !== 'ayna') base.streak = own.glow;
    looks.set(key, pal = Object.freeze({ ...base, deep: dark(base.cape, 0.42), gleam: pale(base.cape, 0.2), shade: dark(base.body, 0.45), rune: bakis === 'ayna' ? '#cdb0ff' : RUNE[robe] || base.glow, plated: !!GARB[robe].plated, uyanis, bakis, who, robe }));
  }
  return pal;
}

/* ==================== YÜZ VE SAÇ ==================== */
/* Alaz: köşeli çene, kirli sakal, kaşında yara. Sera: ince çene, iri ve soğuk gözler. Boyun (0, 0)'dadır. */
const FACE = {
  alaz(c, p) {
    form(c, 'M-7,-6 L-8,6 Q0,10 8,6 L6,-3 Z', dark(p.skin, 0.18), 'ten', EDGE, 1.9); ink(c, 'M-6.6,-4 Q0,3 6,-1 L6.4,2 Q0,6 -7.2,0 Z', 'rgba(40,14,20,0.4)', null);
    form(c, 'M-8.8,-12.6 Q-12.6,-14.6 -12,-10.4 Q-11,-6.6 -8,-7.4 Z', p.skin, 'ten', EDGE, 1.7); form(c, 'M-8.8,-18 Q-9.2,-10 -6.6,-4.6 L-1.4,1 Q3,3 7,0.8 L10,-4.4 Q11.6,-10 10.8,-18 Q9.6,-26 1,-26.4 Q-8,-26 -8.8,-18 Z', p.skin, 'ten', EDGE, 2);
    ink(c, 'M-8.4,-10 Q-6,-5.4 -2,-5.6 Q3,-6.6 6,-5.6 Q9,-5.4 10.8,-9 Q10.6,-6 10,-4.4 L7,0.8 Q3,3 -1.4,1 L-6.6,-4.6 Q-8,-7 -8.4,-10 Z', 'rgba(52,26,24,0.5)', null); ink(c, 'M-8.6,-17 Q-6.6,-11 -7,-5.4 L-4,-2.4 Q-5.4,-10 -4.6,-17 Z', 'rgba(60,20,24,0.28)', null);
    ink(c, 'M-2.4,-12.2 Q0.6,-14 3.6,-11.8 Q1.6,-9.8 -1.4,-10.2 Z M6.4,-11.8 Q8.4,-13.8 10.4,-12.4 Q9.8,-10.2 7.4,-10.2 Z', '#f8efe6', '#3a1c1c', 0.9); disc(c, 1.5, -11.7, 1.35, p.iris, '#3a1410', 0.8); disc(c, 8.6, -11.9, 1.2, p.iris, '#3a1410', 0.8); disc(c, 1.2, -12.2, 0.45, '#ffffff', null); disc(c, 8.3, -12.4, 0.4, '#ffffff', null);
    ink(c, 'M-4,-15.6 L3.6,-13.6 L4.2,-15.2 L-3.4,-17.8 Z M6,-13.8 L11,-15.4 L10.6,-17.2 L6.2,-15.4 Z', p.hair, null); seam(c, 'M5.2,-12 L7,-6.8 L4.6,-6.2', dark(p.skin, 0.42), 1.4); seam(c, 'M1.6,-3 Q4.6,-3.8 7.8,-3.2', '#6b2f2a', 1.6); seam(c, 'M8.6,-18.4 L6.6,-13.4', pale(p.skin, 0.55), 1.1);
  },
  sera(c, p) {
    form(c, 'M-5,-5 L-6,6 Q0,9 6,6 L5,-2 Z', dark(p.skin, 0.12), 'ten', EDGE, 1.8); ink(c, 'M-5,-3.4 Q0,3 5,-0.6 L5.2,2 Q0,5.6 -5.4,0 Z', 'rgba(60,24,50,0.3)', null);
    form(c, 'M-7.6,-18 Q-8.4,-9 -4.8,-3.8 Q-0.6,1 3.4,1.8 Q6.8,1 9.2,-4 Q11,-9.4 10,-18 Q8.4,-25.6 1,-26 Q-6.8,-25.6 -7.6,-18 Z', p.skin, 'ten', EDGE, 1.9); ink(c, 'M-7.4,-17 Q-5.4,-10 -5.8,-4.6 L-2.6,-1.6 Q-4.4,-9 -3.8,-17 Z', 'rgba(110,60,110,0.18)', null); oval(c, -1.6, -6.6, 2.4, 1.3, 'rgba(232,112,124,0.28)'); oval(c, 7.8, -6.8, 1.7, 1.2, 'rgba(232,112,124,0.28)');
    ink(c, 'M-2.8,-11.4 Q0.2,-15 3.6,-12 Q3,-9 0.4,-8.8 Q-1.8,-9 -2.8,-11.4 Z M6,-12 Q8.4,-14.8 10.2,-12.4 Q10,-9.2 8,-9 Q6.4,-9.2 6,-12 Z', '#ffffff', null); oval(c, 1, -11.2, 1.7, 2.1, dark(p.iris, 0.45)); oval(c, 8.2, -11.3, 1.4, 2, dark(p.iris, 0.45)); oval(c, 1, -10.6, 1.15, 1.35, p.iris); oval(c, 8.2, -10.7, 0.95, 1.3, p.iris); disc(c, 0.4, -12.1, 0.6, '#ffffff', null); disc(c, 7.7, -12.2, 0.5, '#ffffff', null);
    seam(c, 'M-3.8,-11.6 Q-0.4,-15.6 3.9,-12.2 M5.8,-12.4 Q8.4,-15.4 10.9,-12.6', '#222a48', 1.7); seam(c, 'M-3.6,-16.6 Q-0.4,-18.4 3.4,-16.4 M6.2,-16.6 Q8.4,-18 10.2,-17', dark(p.streak, 0.35), 1.3); seam(c, 'M5.4,-9 L6.2,-6 L5,-5.7', dark(p.skin, 0.3), 1); ink(c, 'M2.4,-3.2 Q4.4,-4.4 6.6,-3.4 Q4.8,-1.8 2.4,-3.2 Z', '#b4485a', null);
  }
};
/* Alaz'ın saçı: arkaya taranmış, keskin tutamlı, ensesi kısa. Başa yakın durur: yaka, taç ve pelerin ona değmeden oturur.
 * under (GARB.hair 'alt'; kapüşon, sarık): yalnızca başlığın altından görünen şakak ve alın çizgisi çizilir; tepe hiç yoktur ki kumaşın dışına taşmasın. */
const HAIR = {
  alaz(c, p, under) {
    if (under) { form(c, 'M-8.2,-6.4 L-10,-12 L-9.6,-20 Q-7,-25 1,-25.6 Q9,-25.4 11.2,-20 L10.8,-14.4 L9,-19.4 L4.8,-21 L2.4,-17.4 L-0.4,-20.8 L-5,-18.8 L-6.6,-12.4 Z', p.hair, 'bez', EDGE, 1.6); seam(c, 'M-0.4,-20.8 L2.4,-17.4 L3,-21', p.streak, 1.2); return; }
    form(c, 'M-8,-5.8 L-9.2,-14 Q-11.4,-16 -12.8,-13.6 L-12.4,-7.6 L-15,-4.6 L-15.2,-10.6 L-17.8,-12.4 L-16,-17 L-19,-21.4 L-15.6,-24 L-17.6,-29.4 L-11.4,-29.6 L-10.6,-34 L-4,-32.6 L1.4,-35.4 L6,-33 L13.4,-33.8 L13,-29 L16.4,-24.6 L12.6,-23.4 L11.6,-14.2 L9.8,-19.8 L5.2,-22 L3,-17.2 L-0.6,-21.8 L-5.2,-19 L-6.6,-12 Z', p.hair);
    ink(c, 'M-0.6,-21.8 L3,-17.2 L5.2,-22 Q3.6,-27.4 -3,-29.2 Q-9.6,-29.8 -14.6,-26.4 Q-7.6,-27 -3.4,-25 Q-1.2,-23.8 -0.6,-21.8 Z', p.streak, null); seam(c, 'M-0.8,-23.4 Q-3.8,-27.6 -10,-27.6', 'rgba(255,240,214,0.5)', 1);
    seam(c, 'M5.4,-22.6 Q6,-29 -3,-31.6 M9.8,-20.6 Q12,-28 4.6,-32.4 M-5.6,-19.8 Q-10,-23.6 -15.6,-23 M-6.8,-14.6 Q-10.4,-19.6 -15.6,-17.6 M-13.4,-14 L-15,-11', dark(p.hair, 0.55), 1.3); seam(c, 'M8,-24.4 Q9.6,-29 5,-31.6 M12.4,-25.4 L12.2,-29.6', pale(p.hair, 0.3), 1.2);
  },
  sera(c, p) {
    form(c, 'M-8.6,-6 Q-14,-17 -11,-27 Q-7,-35 2,-34.6 Q12,-34 13.4,-23.6 Q14,-15 11.4,-6 Q11.6,-16 9.4,-21.4 Q5.4,-23 3.4,-27.4 Q0.6,-21.8 -5.6,-20.4 Q-7.6,-15 -6.6,-7 Q-6.8,-2.4 -11,1.4 Q-10.2,-3 -8.6,-6 Z', p.hair);
    seam(c, 'M3.4,-27.4 Q3.6,-31 2,-34 M-9.2,-22 Q-6.4,-29.4 0.4,-31.4 M11,-17 Q11.4,-26.4 6,-31.6 M-9.4,-14 Q-9.6,-8 -9.2,-3 M-7,-23 Q-3,-26 1,-29', p.streak, 1.4); seam(c, 'M-8.2,-26.6 Q-4.4,-32 1,-32.6', '#ffffff', 1.7);
  }
};
const NAPE = {
  alaz(c, p, under) {
    form(c, 'M-7,-6 L-8,7 Q0,10 8,7 L7,-6 Z', dark(p.skin, 0.2), 'ten', EDGE, 1.8); if (under) { form(c, 'M-10,-18 L-9.4,-8.6 L-5.4,-3.4 L-2.6,-5.6 L0.4,-2 L3.6,-5.6 L6.4,-3.4 L10,-8.6 L11,-18 Z', p.hair, 'bez', EDGE, 1.6); return; }
    form(c, 'M-10.4,-7 L-13.6,-9 L-12.8,-14 L-16.4,-17.4 L-14,-21.4 L-17,-27 L-11.8,-28.4 L-11.4,-33.4 L-5,-32.4 L0.4,-35.4 L5.4,-32.6 L12,-33.6 L12.2,-28.6 L17,-26.6 L14.2,-21.4 L16.4,-17 L12.8,-14 L13.4,-9 L10,-7 L6.8,-2.4 L4,-5 L0.4,-0.6 L-3.2,-5 L-6.4,-2.4 Z', p.hair);
    ink(c, 'M-0.8,-32 L2.4,-31.8 Q3.8,-20 1,-8 Q-1.4,-18 -0.8,-32 Z', p.streak, null); seam(c, 'M-7.6,-30 Q-9.8,-18 -6.4,-5.4 M7.6,-30 Q9.8,-18 6.6,-5.4 M-13,-25.6 Q-12.6,-18 -10.6,-11 M13,-25 Q12.8,-18 10.6,-11', dark(p.hair, 0.55), 1.4); seam(c, 'M-4.8,-29.6 Q-6.6,-20 -4.4,-11 M5,-29.4 Q6.8,-22 5.2,-14', pale(p.hair, 0.28), 1.2);
  },
  sera(c, p) { form(c, 'M-12,-6 Q-15,-20 -11,-28 Q-6,-35 1,-34.6 Q10,-34.6 13,-26 Q15.6,-17 12,-5 Q8,2 0.6,2.6 Q-8,1.6 -12,-6 Z', p.hair); seam(c, 'M-7,-28 Q-9.4,-14 -6.6,-1 M0.6,-33 Q-1.4,-15 0.6,1 M7.6,-29 Q10.6,-14 7.6,-1', p.streak, 1.6); seam(c, 'M-8.6,-25 Q-4,-31.6 2,-32.4', '#ffffff', 1.5); }
};

/* ==================== PARÇALAR ==================== */
const TORSO = [false, true].map(rear => fine([-34, -58, 68, 84], (c, p) => { GARB[p.robe].torso(c, p, rear); runes(c, p, 'torso'); }));
const HEAD = [
  fine([-36, -54, 72, 72], (c, p) => { const { helm, hair, face } = GARB[p.robe]; if (face !== 'kapali' && face !== 'golge') FACE[p.who](c, p); if (hair) HAIR[p.who](c, p, hair === 'alt'); else if (p.who === 'sera' && face !== 'kapali') { form(c, 'M-8,-14 Q-13,-4 -14,8 Q-10,11 -8,6 Q-7,-4 -5,-13 Z', p.hair, 'bez', EDGE, 1.7); seam(c, 'M-9,-8 Q-11,0 -11,7', p.streak, 1.2); } helm(c, p, false); }),
  fine([-36, -54, 72, 78], (c, p) => { const { helm, hair } = GARB[p.robe]; if (hair) NAPE[p.who](c, p, hair === 'alt'); else form(c, 'M-6,-6 L-7,7 Q0,10 7,7 L6,-6 Z', dark(p.skin, 0.2), 'ten', EDGE, 1.8); helm(c, p, true); })
];
const PAD = fine([-18, -34, 50, 64], (c, p) => { GARB[p.robe].pad(c, p); runes(c, p, 'pad'); });
const UPPER = fine([-12, -10, 24, 36], (c, p) => armOf(p).upper(c, p)), FORE = fine([-13, -12, 26, 42], (c, p) => { armOf(p).fore(c, p); runes(c, p, 'limb'); });
const THIGH = fine([-12, -8, 24, 34], (c, p) => legOf(p).thigh(c, p)), SHANK = fine([-12, -10, 24, 36], (c, p) => { legOf(p).shank(c, p); runes(c, p, 'limb'); }), FOOT = fine([-10, -8, 28, 18], paintFoot);

/* ==================== İSKELET ==================== */
/* Alaz geniş omuzlu, ağır ve yere yakın durur; Sera ince, uzun bacaklı ve hafiftir. Birim: çarpıştığı dairenin birimi. */
export const BODY = {
  alaz: { hip: -5.2, sh: 10.4, top: -17, neck: -20.4, arm: 10.2, fore: 10, thigh: 10.8, shin: 10.2, ankle: 2.2, hips: 3.9, stance: 7.2, stride: 7, thick: 1.06, pad: 0.96 },
  sera: { hip: -6, sh: 7, top: -16.8, neck: -20, arm: 9.4, fore: 9.2, thigh: 11.2, shin: 10.6, ankle: 2.2, hips: 2.9, stance: 5, stride: 7.6, thick: 0.8, pad: 0.76 }
};
/* Sera'nın saçı sırtından akar; ayrı bir kumaştır. */
const MANE = front => ({ at: [-2.4, -29], len: 25, w: [3.6, 4.6, 4.8, 3.8, 1.6], hem: [0, 2.4, 0], folds: [[0.34, 'streak', 0.9, 1], [0.66, 'streak', 0.9, 2]], fill: 'hair', edge: null, trim: null, lay: front ? 0 : 1, back: 1.3, fly: 1.4, weight: 0.8 });
const rigs = new Map();
export function rigOf(pal) {
  const key = pal.who + pal.robe; let r = rigs.get(key); if (r) return r;
  const { cloth, hair } = GARB[pal.robe], [front, rear] = cloth(pal), mane = pal.who === 'sera' && hair;
  rigs.set(key, r = Object.freeze({ b: BODY[pal.who], torso: TORSO, head: HEAD, pad: PAD, upper: UPPER, fore: FORE, thigh: THIGH, shank: SHANK, foot: FOOT, cloth: [mane ? [...front, MANE(true)] : front, mane ? [...rear, MANE(false)] : rear] })); return r;
}
const wield = (g, blade, flash) => stamp(g, SWORD, blade, flash);
/* p: rig.js → still duruşu • pal: lookOf • blade: bladeOf; eli boşsa null */
export const person = (g, p, pal, blade) => figure(g, rigOf(pal), pal, p, blade ? wield : null, blade);
