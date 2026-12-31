/* ============================================================================
 * hazards.js — Çağ tehlikeleri: on çağın her birinin arenasına özgü olay. Bekle → uyar → vur. Tuzaktan farkı: yeri belli değildir, seni arar;
 * uyarısı uzundur ve hiçbir zorlukta kısalmaz. Darbesi canının payıdır: iki kahramana da her bölümde aynı ağırlıkta gelir ve tek başına öldürecek kadar büyümez.
 * Yol da Sonsuz Çember de bu dosyadan oynar. Kendi rastgeleliğini tutar: savaşın zarını tüketmez, tehlikesiz savaş bir adım bile değişmez.
 * ==========================================================================*/
import { ARENA } from './tuning.js';
import { TAU, clamp, createRandom, touches } from './geometry.js';
import { alive, hitEnemy, strikeHero, tell } from './combat.js';
import { txt } from './i18n.js';

const own = o => Object.freeze(o);
/* cag: evi • warn: uyarı (sn) • live: sürdüğü süre • pay: darbesi, canının payı (0: vurmaz, konumunu zorlar) • foe, poise: rakibe, temel gücünün katı • basar: yalnızca başladığı anda vurur
 * ne: ilk görüldüğünde söylenen ipucu • r, len, half: alanı */
export const HAZARDS = own({
  zincir: own({ cag: 1, get ad() { return txt('hazards.zincir.ad'); }, warn: 1.2, live: 0.5, pay: 0.11, foe: 1.6, poise: 40, basar: true, r: 84, get ne() { return txt('hazards.zincir.ne'); } }),
  sirca: own({ cag: 2, get ad() { return txt('hazards.sirca.ad'); }, warn: 1.2, live: 0.4, pay: 0.1, foe: 1.2, poise: 24, basar: true, r: 60, n: 3, away: 150, get ne() { return txt('hazards.sirca.ne'); } }),
  lav: own({ cag: 3, get ad() { return txt('hazards.lav.ad'); }, warn: 1.3, live: 0.8, pay: 0.11, foe: 1.6, poise: 24, half: 26, get ne() { return txt('hazards.lav.ne'); } }),
  firtina: own({ cag: 4, get ad() { return txt('hazards.firtina.ad'); }, warn: 1.3, live: 2.5, pay: 0, r: 82, push: 74, slow: 0.62, get ne() { return txt('hazards.firtina.ne'); } }),
  nabiz: own({ cag: 5, get ad() { return txt('hazards.nabiz.ad'); }, warn: 1.3, live: 1.75, pay: 0.1, foe: 1, poise: 20, speed: 370, band: 26, get ne() { return txt('hazards.nabiz.ne'); } }),
  catlak: own({ cag: 6, get ad() { return txt('hazards.catlak.ad'); }, warn: 1.1, live: 0.45, pay: 0.11, foe: 1.6, poise: 30, basar: true, lanes: 5, len: 118, half: 17, get ne() { return txt('hazards.catlak.ne'); } }),
  girdap: own({ cag: 7, get ad() { return txt('hazards.girdap.ad'); }, warn: 1.2, live: 3.2, pay: 0, r: 112, slow: 0.55, get ne() { return txt('hazards.girdap.ne'); } }),
  isin: own({ cag: 8, get ad() { return txt('hazards.isin.ad'); }, warn: 1.4, live: 3.4, pay: 0.1, foe: 1, poise: 14, half: 32, speed: 96, get ne() { return txt('hazards.isin.ne'); } }),
  cekim: own({ cag: 9, get ad() { return txt('hazards.cekim.ad'); }, warn: 1.2, live: 2.2, pay: 0.12, foe: 1.8, poise: 40, r: 116, push: 82, reach: 640, get ne() { return txt('hazards.cekim.ne'); } }),
  kiliclar: own({ cag: 10, get ad() { return txt('hazards.kiliclar.ad'); }, warn: 1.2, live: 2, pay: 0.11, foe: 1.4, poise: 26, basar: true, r: 56, n: 3, away: 138, get ne() { return txt('hazards.kiliclar.ne'); } })
});
export const HAZARD_IDS = Object.freeze(Object.keys(HAZARDS));
export const hazardOf = cag => HAZARD_IDS[clamp(cag || 1, 1, 10) - 1];
/* safe: odanın başındaki güvenli süre • first: ilk uyarıya kadar eklenen • gap: iki tehlike arası • least: Sonsuz Çember'de bile inmediği aralık • most: bir darbenin alabileceği en büyük can payı
 * from: ilk iki bölüm VUR ile ATIL'ı öğretir, tehlike sonra başlar • breath: mühür söndükten sonraki nefes • trail: "önceki konumun" kaç saniye geriden okunur */
export const HAZARD_RULES = own({ safe: 3, first: own([1, 4]), gap: own([8, 14]), least: 4, most: 0.2, from: 3, breath: 1.2, trail: 0.45, near: 46 });
const COMBAT = 'tehlike'; // hitEnemy'nin kind'ı: rün, görev ve ulti dolumu bunu saymaz

/* Yolun planına tehlikeleri ekler. Planın kendisi (road.js) değişmez: denge ölçümleri tehlikesiz plan üstündedir. */
export const withHazards = plan => ({ ...plan, rooms: plan.rooms.map(r => (r.bolum >= HAZARD_RULES.from ? { ...r, hazards: { ids: [hazardOf(plan.cag)], pace: 1, force: 1 } } : r)) });

/* set: { ids: sırayla gelenler, pace: sıklık katı, force: darbe katı } • z: süren tehlike */
export function createHazards(set, seed = 1) {
  if (!set?.ids?.length) return null;
  const R = createRandom(seed), { safe, first } = HAZARD_RULES;
  return { ...set, R, z: null, k: 0, wait: safe + first[0] + R() * (first[1] - first[0]), trail: null, past: null, trailT: 0, isabet: 0, siyrilma: 0, kusursuz: 0 };
}
const pause = z => Math.max(HAZARD_RULES.least, (HAZARD_RULES.gap[0] + z.R() * (HAZARD_RULES.gap[1] - HAZARD_RULES.gap[0])) / z.pace);
/* Sahne açılınca, boss yüz değiştirince ve oda bitince: süren tehlike izsiz kalkar, kimseye değmez. */
export function clearHazards(w) { const hz = w.hazard; if (!hz) return; if (hz.z) { hz.z = null; tell(w, 'tehlike_sondu', w.hero.x, w.hero.y); } hz.wait = Math.max(hz.wait, HAZARD_RULES.safe); hz.trail = hz.past = null; hz.trailT = 0; }

/* ==================== YERLEŞİM ==================== */
const disc = (x, y, r) => ({ kind: 'disc', x: clamp(x, r * 0.6, ARENA.w - r * 0.6), y: clamp(y, r * 0.6, ARENA.h - r * 0.6), r });
const lane = (x, y, a, len, half) => ({ kind: 'lane', x, y, x2: x + Math.cos(a) * len, y2: y + Math.sin(a) * len, a, half });
/* Biri üstünde, ötekiler çevresinde: aralarında her zaman boş zemin kalır. */
function spread(h, c, R) { const turn = R() * TAU, out = [disc(h.x, h.y, c.r)]; for (let i = 1; i < c.n; i++) { const a = turn + (i - 1) / (c.n - 1) * TAU + (R() - 0.5) * 0.7, s = disc(h.x + Math.cos(a) * c.away, h.y + Math.sin(a) * c.away, c.r); if (out.every(o => Math.hypot(o.x - s.x, o.y - s.y) > c.r * 2 + 14)) out.push(s); } return out; }
/* Dönen: { shapes: vurduğu alanlar, a: yönü } */
const LAY = {
  zincir: (h, c, R) => { const a = R() * TAU, d = R() * 40; return { shapes: [disc(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, c.r)] }; },
  sirca: (h, c, R) => ({ shapes: spread(h, c, R) }), kiliclar: (h, c, R) => ({ shapes: spread(h, c, R) }),
  lav(h, c, R) { const a = R() * Math.PI, far = 1400, s = lane(h.x - Math.cos(a) * far / 2, h.y - Math.sin(a) * far / 2, a, far, c.half); return { a, shapes: [s] }; },
  firtina(h, c, R) { const a = h.x < ARENA.w / 2 ? 0 : Math.PI, up = R() < 0.5 ? 1 : -1; return { a, shapes: [disc(h.x + Math.cos(a) * 150, h.y + up * 40, c.r)] }; }, // buz, itildiğin yandadır ama yolunu kapatmaz
  nabiz: (h, c) => ({ shapes: [{ kind: 'ring', x: ARENA.w / 2, y: ARENA.h / 2, rad: 0, band: c.band }] }),
  catlak(h, c, R, past) { const p = past || h, turn = R() * TAU; return { a: turn, x: p.x, y: p.y, shapes: [{ kind: 'fan', lanes: Array.from({ length: c.lanes }, (_, i) => lane(p.x, p.y, turn + i / c.lanes * TAU + (R() - 0.5) * 0.4, c.len * (0.8 + R() * 0.35), c.half)) }] }; },
  girdap(h, c, R) { const a = R() * TAU; return { shapes: [disc(h.x + Math.cos(a) * 60, h.y + Math.sin(a) * 60, c.r)] }; },
  isin(h, c, R) { const right = h.x > ARENA.w / 2 ? R() < 0.7 : R() < 0.3, x = clamp(h.x + (right ? -170 : 170), c.half, ARENA.w - c.half); return { a: right ? 0 : Math.PI, shapes: [lane(x, 0, Math.PI / 2, ARENA.h, c.half)] }; }, // huzme sana doğru gelir ama hep en az 170 birim öteden başlar
  cekim(h, c, R) { const flat = Math.abs(h.x / ARENA.w - 0.5) < Math.abs(h.y / ARENA.h - 0.5), m = 78, k = 0.25 + R() * 0.5; return { shapes: [flat ? disc(ARENA.w * k, h.y < ARENA.h / 2 ? ARENA.h - m : m, c.r) : disc(h.x < ARENA.w / 2 ? ARENA.w - m : m, ARENA.h * k, c.r)] }; } // odak uzak kenardadır: çekim seni duvara değil açığa sürükler
};
/* Tehlikeyi hemen uyarıya sokar (Admin de buradan tetikler). */
export function fireHazard(w, id) {
  const c = HAZARDS[id]; if (!c) return false;
  const hz = w.hazard ||= createHazards({ ids: [id], pace: 1, force: 1 }, 1), h = w.hero, { shapes, a = 0, x, y } = LAY[id](h, c, hz.R, hz.trail), at = shapes[0];
  hz.z = { id, c, shapes, a, x: x ?? at.x, y: y ?? at.y, state: 'warn', t: 0, warn: c.warn, live: c.live, hit: false, near: false, perfect: false, struck: new Set() };
  tell(w, 'tehlike_uyari', hz.z.x, hz.z.y, { hazard: id }); return true;
}

/* ==================== ETKİ ==================== */
const over = (z, x, y, pad) => z.shapes.some(s => touches(s, x, y, pad));
function caught(w, z) { if (z.hit) return; z.hit = true; w.hazard.isabet++; tell(w, 'hazardHit', w.hero.x, w.hero.y, { hazard: z.id }); }
/* Darbe canın payıdır: baskı ve bölüm çarpanı burada geri alınır, yalnızca tavanlı pay kalır. */
function burn(w, z) {
  const h = w.hero, { c } = z, { force } = w.hazard;
  if (!z.hit && c.pay) for (const s of z.shapes) {
    if (h.safe > 0 && h.since <= h.kit.dash.time + 0.12 && touches(s, h.x, h.y, h.r)) z.perfect = true; // tam üstündeyken ATIL'daydın
    const share = Math.min(HAZARD_RULES.most, c.pay * force);
    if (strikeHero(w, s, { x: s.kind === 'lane' ? h.x + Math.sin(s.a) : s.x ?? z.x, y: s.kind === 'lane' ? h.y - Math.cos(s.a) : s.y ?? z.y, role: z.id, trap: true }, share * h.hpMax / (w.axes.dmg * w.growth.dmg))) { caught(w, z); break; }
  }
  if (c.foe) for (const e of w.enemies) if (alive(e) && !z.struck.has(e.id) && !(e.state === 'strike' && e.move.kind === 'atla') && over(z, e.x, e.y, e.r * 0.5)) {
    z.struck.add(e.id); hitEnemy(w, e, { dmg: c.foe * h.kit.base.dmg, poise: c.poise * w.growth.poise, push: 90, x: z.x, y: z.y, kind: COMBAT, through: true, heavy: false });
  }
}
/* Zemini ağırlaştırır; haste'i traps.js her adımın başında 1'e çeker. */
function drag(w, z, slow) {
  const h = w.hero;
  if (h.act !== 'dash' && over(z, h.x, h.y, 0)) { h.haste = Math.min(h.haste, 1 - (1 - slow) * (1 - (h.kit.direnc || 0))); if (h.safe <= 0) caught(w, z); }
  for (const e of w.enemies) if (alive(e) && over(z, e.x, e.y, 0)) e.haste *= e.cfg.boss ? 1 - (1 - slow) * 0.5 : slow;
}
/* Hafif itiş: yürüyüşün üçte birini geçmez, ATIL ve dokunulmazlık onu hiç duymaz. */
function shove(w, a, v, dt) {
  const h = w.hero; if (h.act !== 'dash' && h.safe <= 0 && h.hp > 0) { h.x = clamp(h.x + Math.cos(a) * v * dt, h.r, ARENA.w - h.r); h.y = clamp(h.y + Math.sin(a) * v * dt, h.r, ARENA.h - h.r); }
  for (const e of w.enemies) if (alive(e) && e.state !== 'strike' && !e.cfg.boss) { e.x = clamp(e.x + Math.cos(a) * v * dt / e.cfg.mass * 0.6, e.r, ARENA.w - e.r); e.y = clamp(e.y + Math.sin(a) * v * dt / e.cfg.mass * 0.6, e.r, ARENA.h - e.r); }
}
const LIVE = {
  lav: burn,
  firtina(w, z, dt) { shove(w, z.a, z.c.push, dt); drag(w, z, z.c.slow); },
  nabiz(w, z) { z.shapes[0].rad = z.t * z.c.speed; burn(w, z); },
  girdap(w, z) { drag(w, z, z.c.slow); },
  isin(w, z, dt) { const s = z.shapes[0]; s.x = s.x2 = s.x + Math.cos(z.a) * z.c.speed * dt; z.x = s.x; burn(w, z); },
  /* Çeker, sonra patlar: darbe yalnızca son anda ve çizilen dairededir. */
  cekim(w, z, dt) { const h = w.hero, d = Math.hypot(z.x - h.x, z.y - h.y); if (d > 24 && d < z.c.reach) shove(w, Math.atan2(z.y - h.y, z.x - h.x), z.c.push * (1 - d / z.c.reach * 0.5), dt); if (z.t >= z.live) { tell(w, 'tehlike_patla', z.x, z.y, { hazard: z.id, r: z.c.r }); burn(w, z); } }
};
function start(w, z) { z.state = 'live'; z.t = 0; tell(w, 'tehlike', z.x, z.y, { hazard: z.id, a: z.a, shapes: z.shapes }); if (z.c.basar) burn(w, z); }
function end(w, z) {
  const hz = w.hazard; hz.z = null; hz.wait = pause(hz); hz.k++;
  if (z.hit || !z.near && !z.perfect) return; // hiç tehdit etmediği oyuncu sıyrılmış sayılmaz
  hz.siyrilma++; if (z.perfect) hz.kusursuz++; tell(w, 'hazardDodged', w.hero.x, w.hero.y, { hazard: z.id, perfect: z.perfect });
}
/* Boss'un kendi mühürleri önce gelir: yerde mühür varken ve Taçlı Sevgili'nin sıradaki mührü yakınken tehlike başlamaz. */
const yields = (w, id) => w.seals.length > 0 || w.enemies.some(e => e.faz === 2 && e.state !== 'dead' && e.sealT < HAZARDS[id].warn + 0.6);

/* dt: rakiplerin zamanı; kusursuz kaçınma tehlikeyi de yavaşlatır. */
export function stepHazards(w, dt) {
  const hz = w.hazard; if (!hz) return;
  if (w.phase !== 'fight' || w.hero.hp <= 0) { if (hz.z && w.phase !== 'intro') clearHazards(w); return; }
  const h = w.hero; if ((hz.trailT -= dt) <= 0) { hz.trailT = HAZARD_RULES.trail; hz.trail = hz.past || { x: h.x, y: h.y }; hz.past = { x: h.x, y: h.y }; }
  const { z } = hz;
  if (!z) { hz.wait -= dt; if (hz.wait > 0) return; const id = hz.ids[hz.k % hz.ids.length]; if (yields(w, id)) { hz.wait = HAZARD_RULES.breath; return; } fireHazard(w, id); return; }
  if (w.seals.length && w.enemies.some(e => e.faz === 2)) { hz.z = null; hz.wait = HAZARD_RULES.breath; tell(w, 'tehlike_sondu', z.x, z.y); return; }
  z.t += dt; if (!z.near && over(z, h.x, h.y, HAZARD_RULES.near)) z.near = true;
  if (z.state === 'warn') { if (z.t >= z.warn) start(w, z); return; }
  LIVE[z.id]?.(w, z, dt); if (hz.z === z && z.t >= z.live) end(w, z);
}
