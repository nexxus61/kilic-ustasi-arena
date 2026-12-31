/* ============================================================================
 * tuning.js — Savaşın bütün sayıları. Kural dosyaları ve çizim buradan okur; başka yere ikinci kez sayı yazılmaz.
 * Uzunluk birimi arena birimidir (kahramanın yarıçapı 18), süre saniyedir. Hiçbir modülü import etmez.
 * ==========================================================================*/
import { txt } from './i18n.js';
const freeze = o => { for (const v of Object.values(o)) if (v && typeof v === 'object') freeze(v); return Object.freeze(o); };

export const TICK = 1 / 60;                          // motor her zaman bu adımla yürür; ekran hızı kuralları etkilemez
export const ARENA = freeze({ w: 840, h: 1000 });
export const VIEW_SHORT = 540;                       // ekranın kısa kenarı her cihazda bu kadar birim gösterir
export const FAIR = 262;                             // rakip ancak bu mesafeden yakındayken saldırıya başlar: ekran dışından vurulmazsın

/* ==================== KAHRAMAN ==================== */
export const HERO = freeze({
  r: 18, hp: 100, speed: 240, accel: 2600, brake: 3400, turn: 18,
  hitbox: 0.62,                                      // darbe, görünen gövdenin yalnızca ortasına değerse sayılır
  hurt: { safe: 0.65, push: 260, stun: 0.12 },
  /* VUR: üç savuruşluk zincir. arc: taranan açı • step: hedefe en çok bu kadar sokulur */
  swing: [
    { windup: 0.07, active: 0.07, recover: 0.16, arc: 2.2, reach: 98, dmg: 10, poise: 10, push: 90, step: 62 },
    { windup: 0.06, active: 0.07, recover: 0.17, arc: 2.2, reach: 98, dmg: 10, poise: 10, push: 90, step: 62 },
    { windup: 0.12, active: 0.08, recover: 0.27, arc: 2.7, reach: 112, dmg: 18, poise: 26, push: 260, step: 78 }
  ],
  swingWalk: 0.45, recoverWalk: 0.75,                // vururken yürüme hızı: hem kaçıp hem vurmak bedava değil
  chainKeep: 0.45, tapBuffer: 260, dashBuffer: 220,  // zincirin unutulma süresi • erken VUR ve ATIL basışının saklanması (ms)
  aim: { range: 150, side: 80 },                     // hedef seçimi: bu uzaklıkta aranır, yandaki rakip bu kadar uzak sayılır
  recoil: { time: 0.1, push: 130 },                  // kalkana çarpan kılıç geri teper
  /* ATIL: kısa, dokunulmaz sıçrama. perfect: darbeden en çok bu kadar önce atılırsan kusursuzdur */
  dash: { time: 0.18, dist: 180, safe: 0.21, rest: 0.85, perfect: 0.15 },
  perfect: { slow: 0.3, time: 0.55, gap: 1.2 },      // kusursuz kaçınma: rakipler yavaşlar, ATIL geri gelir
  /* DÖN: çevreyi tarar, kalkan kırar, havadaki oku düşürür */
  spin: { windup: 0.17, active: 0.2, recover: 0.17, reach: 130, dmg: 18, poise: 45, push: 330, rest: 5, walk: 0.55 },
  crit: { chance: 0.05, mul: 1.8 },
  /* Sert tavanlar: ikisini de combat.js zorlar, hiçbir sistem aşamaz. */
  shield: 0.2,                                       // kalkan (canından önce kırılan mavi halka) en çok canın bu payı kadar birikir
  heal: 0.25                                         // bir odada dönebilecek canın toplam payı; oda arasındaki dinlenme sayılmaz
});

/* ==================== RAKİPLER ==================== */
/* track: uyarı seni izler • lock: uyarı kilitlenir, kaçış süren budur • recover: ıskaladıktan sonra açık kaldığı süre
 * rest: iki saldırı arası • poise: denge; bitince sersemler • mass: itilmeye direnç • cost: odanın bütçesindeki ve altındaki payı
 * kind: saldırının biçimi; uyarı ve vuruş enemies.js'te bu ada göre seçilir */
const BORN = {
  hamleci: {
    get ad() { return txt('tuning.hamleci.ad'); }, cost: 1, hp: 58, r: 18, speed: 158, turn: 8, poise: 36, mass: 1, near: 120, far: 205,
    attack: { kind: 'hamle', range: 215, track: 0.42, lock: 0.38, len: 262, half: 24, strike: 0.25, recover: 0.8, dmg: 14, rest: 1.7 }
  },
  okcu: {
    get ad() { return txt('tuning.okcu.ad'); }, cost: 1, hp: 36, r: 16, speed: 172, turn: 9, poise: 20, mass: 0.8, near: 170, far: 238,
    /* hop: dibine girilince geri sıçrar ve hemen ok kurar. near: bu kadar yaklaşınca • rest: iki sıçrama arası • quick: sıçradıktan sonraki atışta izlemenin payı */
    hop: { near: 175, dist: 120, time: 0.3, rest: 1.3, quick: 0.05 },
    attack: { kind: 'ok', range: FAIR, track: 0.62, lock: 0.32, speed: 560, half: 5, recover: 0.45, dmg: 11, rest: 2 }
  },
  kalkanli: {
    get ad() { return txt('tuning.kalkanli.ad'); }, cost: 1.6, hp: 92, r: 22, speed: 112, turn: 2.4, poise: 66, mass: 2.4, near: 0, far: 74,
    guard: { half: 1.15, dmg: 0.1, poise: 0.4 },     // önden gelen VUR'un geçen payı
    attack: { kind: 'darbe', range: 98, track: 0.5, lock: 0.42, reach: 122, half: 0.95, strike: 0.12, recover: 1, dmg: 20, rest: 1.3 }
  },
  /* İlk çağdan sonra gelenler. alone: yanında yoldaşı kalmayınca yaklaştığı uzaklık */
  mizrakci: {
    get ad() { return txt('tuning.mizrakci.ad'); }, cost: 1.3, hp: 62, r: 18, speed: 138, turn: 7, poise: 44, mass: 1.3, near: 122, far: 176,
    attack: { kind: 'yargi', min: 84, range: 192, track: 0.5, lock: 0.42, len: 206, half: 17, strike: 0.12, recover: 0.85, dmg: 15, rest: 1.5 } // min: dibindekine uzun silahını çeviremez
  },
  davulcu: {
    get ad() { return txt('tuning.davulcu.ad'); }, cost: 1.5, hp: 68, r: 19, speed: 118, turn: 6, poise: 38, mass: 1.2, near: 196, far: 246, alone: 78,
    beat: { r: 240, speed: 1.2, rest: 1.6, every: 1.2 }, // çevresindeki yoldaşlarının yürüyüşü ve dinlenmesi bu kat hızlanır
    attack: { kind: 'cark', range: 100, r: 112, track: 0.5, lock: 0.44, strike: 0.14, recover: 0.95, dmg: 13, rest: 1.9 }
  },
  akinci: {
    get ad() { return txt('tuning.akinci.ad'); }, cost: 1.5, hp: 56, r: 18, speed: 152, turn: 8, poise: 38, mass: 1, near: 150, far: 232,
    attack: { kind: 'atla', range: 252, track: 0.5, lock: 0.44, r: 78, strike: 0.34, recover: 1, dmg: 16, rest: 1.9 }
  },
  /* Zinciri isabet ederse seni önüne çeker. cek: çekişin hızı */
  kancaci: {
    get ad() { return txt('tuning.kancaci.ad'); }, cost: 1.4, hp: 66, r: 18, speed: 142, turn: 7, poise: 42, mass: 1.4, near: 132, far: 202,
    attack: { kind: 'kanca', min: 70, range: 216, track: 0.5, lock: 0.42, len: 236, half: 15, strike: 0.14, recover: 1, dmg: 10, rest: 1.6, cek: 1000 }
  },
  /* Uzak durur, olduğun yere gülle düşürür. strike: güllenin havada kaldığı süre */
  havanci: {
    get ad() { return txt('tuning.havanci.ad'); }, cost: 1.5, hp: 62, r: 19, speed: 112, turn: 5, poise: 40, mass: 1.6, near: 186, far: 246,
    attack: { kind: 'havan', min: 90, range: FAIR, track: 0.5, lock: 0.48, r: 78, strike: 0.42, recover: 0.9, dmg: 17, rest: 2 }
  },
  /* İlk boss. Her perdede aynı kişidir ama yeni hamle öğrenir. from: bu perdeden itibaren • min, range: hamleyi seçtiği uzaklık */
  bekci: {
    get ad() { return txt('tuning.bekci.ad'); }, boss: true, cost: 1, hp: 470, r: 34, speed: 128, turn: 3, poise: 150, mass: 9, near: 0, far: 96, calm: 5, stun: 1.7,
    moves: {
      savur: { kind: 'darbe', from: 1, min: 0, range: 170, track: 0.5, lock: 0.44, reach: 172, half: 1.15, strike: 0.14, recover: 0.95, dmg: 18, rest: 0.75 },
      atla: { kind: 'atla', from: 1, min: 130, range: FAIR, track: 0.55, lock: 0.42, r: 94, strike: 0.32, recover: 1.25, dmg: 22, rest: 0.8 },
      halka: { kind: 'halka', from: 2, min: 0, range: FAIR, track: 0.6, lock: 0.4, reach: 430, speed: 500, band: 24, strike: 0.78, recover: 0.7, dmg: 15, rest: 0.8 },
      yarik: { kind: 'yarik', from: 3, min: 100, range: FAIR, track: 0.5, lock: 0.46, gap: 0.62, len: 430, half: 22, strike: 0.16, recover: 0.95, dmg: 17, rest: 0.75 }
    },
    rage: { at: 0.5, rest: 0.55, speed: 1.15, combo: 0.5 }   // canı yarıya inince: daha az bekler, bazı hamleleri ardı ardına bağlar
  },
  /* Ayna: senin gölgen. duel: yalnızca düelloda çıkar, aklı mirror.js'tedir • can, denge ve darbe taban değerdir; duel.js takımına göre büyütür */
  ayna: {
    get ad() { return txt('tuning.ayna.ad'); }, boss: true, duel: true, cost: 1, hp: 520, r: 18, speed: 222, turn: 12, poise: 130, mass: 1.1, calm: 3.5, stun: 0.75,
    moves: {
      savur: { kind: 'darbe', min: 0, range: 152, track: 0.24, lock: 0.3, reach: 114, half: 0.9, strike: 0.1, recover: 0.46, dmg: 14 },
      cark: { kind: 'cark', min: 0, range: 104, track: 0.26, lock: 0.34, r: 126, strike: 0.16, recover: 0.52, dmg: 17 },
      hamle: { kind: 'hamle', min: 132, range: 232, track: 0.26, lock: 0.34, len: 236, half: 22, strike: 0.2, recover: 0.56, dmg: 16 },
      yargi: { kind: 'yargi', min: 120, range: FAIR, track: 0.36, lock: 0.42, len: 340, half: 34, strike: 0.14, recover: 0.8, dmg: 20 }
    }
  }
};
/* ==================== YEMİNSİZLER ==================== */
/* İkinci Kitap'ın rakipleri: tanıdığın rakibin yeminini bozmuş hâli. Sayısı değil saldırısı değişir; uyarı dili ve kilit süresi aynıdır.
 * soy: kimden geldiği (gövdesi, renkleri) • from: ilk çıktığı bölüm • sonra: saldırının hemen ardından gelen, kendi başına yapmadığı ikinci saldırı (LINKED) */
export const LINKED = 999;
const born = (soy, from, more) => { const b = BORN[soy], { attack, ...body } = b; return { ...body, get ad() { return txt('tuning.born.ad', { a: b.ad }); }, soy, from, cost: Math.round(b.cost * 12) / 10, hp: Math.round(b.hp * 1.12), r: b.r + 1, ...more }; };
const reap = o => ({ kind: 'cark', from: LINKED, min: 0, range: 150, r: 100, track: 0.14, lock: 0.44, strike: 0.14, recover: 1.05, dmg: 13, rest: 1.7, ...o });
const { hamleci, kalkanli, akinci, kancaci, havanci, davulcu } = BORN;
export const ROLES = freeze({
  ...BORN,
  hamleci_y: born('hamleci', 501, { moves: { hamle: { ...hamleci.attack, min: 0, sonra: 'bicis' }, bicis: reap() } }),
  okcu_y: born('okcu', 551, { moves: { yaylim: { kind: 'yaylim', min: 0, range: FAIR, gap: 0.3, lanes: 3, track: 0.62, lock: 0.36, speed: 540, len: FAIR * 1.6, half: 5, recover: 0.6, dmg: 10, rest: 2.1 } } }),
  mizrakci_y: born('mizrakci', 651, { moves: { yarik: { kind: 'yarik', min: 84, range: 192, gap: 0.42, lanes: 3, track: 0.52, lock: 0.46, len: 206, half: 15, strike: 0.12, recover: 0.95, dmg: 14, rest: 1.6 } } }),
  kalkanli_y: born('kalkanli', 701, { far: 150, moves: { darbe: { ...kalkanli.attack, min: 0 }, kosu: { kind: 'hamle', min: 108, range: 228, track: 0.5, lock: 0.46, len: 240, half: 26, strike: 0.3, recover: 1.15, dmg: 18, rest: 1.4 } } }),
  akinci_y: born('akinci', 751, { moves: { atla: { ...akinci.attack, min: 0, sonra: 'ikinci' }, ikinci: { ...akinci.attack, from: LINKED, min: 0, r: 70, track: 0.14, strike: 0.32, recover: 1.1, dmg: 14 } } }),
  davulcu_y: born('davulcu', 851, { beat: { ...davulcu.beat, r: 280 }, moves: { halka: { kind: 'halka', min: 0, range: 236, track: 0.55, lock: 0.46, reach: 250, speed: 330, band: 20, strike: 0.7, recover: 0.95, dmg: 12, rest: 2 } } }),
  kancaci_y: born('kancaci', 901, { moves: { kanca: { ...kancaci.attack, sonra: 'bicis' }, bicis: reap({ r: 106 }) } }),
  havanci_y: born('havanci', 951, { moves: { havan: { ...havanci.attack, sonra: 'ikinci' }, ikinci: { ...havanci.attack, from: LINKED, min: 0, track: 0.16, strike: 0.36, recover: 1.05, dmg: 15 } } })
});
/* Rakibin bilinen hamleleri: tek saldırısı olan da, birkaçı olan da aynı biçimde okunur. */
export const movesOf = cfg => cfg.moves || { saldiri: cfg.attack };
export const EVOLVED = freeze(Object.fromEntries(Object.entries(ROLES).filter(([, r]) => r.soy).map(([id, r]) => [r.soy, id])));
export const STAGGER = freeze({ time: 1.25, dmg: 1.35, harden: 1.3, calm: 2.2 }); // harden: her sersemlemede denge büyür, sonsuz kilit olmaz
export const FRIENDLY = freeze({ dmg: 0.6, poise: 24, push: 240 });               // rakibin saldırısı yoldaşına da değer
export const WALL_STUN = 0.95;                                                     // hamlesi duvara çarpan rakip sersemler
export const SPAWN = freeze({ time: 0.75, boss: 1.3, away: 225, margin: 60 });

/* ==================== BASKI ==================== */
/* Zorluğun tek girdisi 0–1 arası baskıdır. Rakip canı artmaz: sıklaşır, birlikte gelir, önünü keser ve kaçış süren kısalır.
 * predict: saldırının koştuğun yerin önüne kurulma olasılığı */
const mix = (a, b) => p => a + (b - a) * p;
const AXES = { attackers: mix(1, 4.4), rest: mix(1.2, 0.45), gap: mix(0.75, 0.16), track: mix(1.12, 0.86), lock: mix(1.14, 0.8), dmg: mix(0.74, 1.24), speed: mix(0.94, 1.16), predict: mix(0.45, 0.85) };
export const AXIS_NAMES = Object.freeze(Object.keys(AXES));
export function axesAt(pressure) {
  const p = Math.max(0, Math.min(1, Number(pressure) || 0));
  return Object.fromEntries(AXIS_NAMES.map(k => [k, AXES[k](p)]));
}

/* Av: isabet almadan koşup duran, zorluk ne olursa olsun, git gide sıkışır. calm: serbest süre • full: baskının doyduğu süre
 * land: isabetin geri aldığı süre • speed, rest, gap: doyunca rakibin hızı, bekleyişi ve uyarı arası bu katına gelir • cut: en çok kaç saniye sonraki yerine koşar
 * trap: tuzakların bekleyişi bu kat hızlı geçer */
export const HUNT = freeze({ calm: 4, full: 13, land: 3, speed: 1.55, rest: 0.4, gap: 0.45, cut: 1.5, trap: 2.2 });

/* ==================== TUZAKLAR ==================== */
/* Seni de rakibini de vurur. warn: uyarı; hiçbir zorlukta kısalmaz • live: yaktığı süre • rest: bekleyiş • first: odanın başındaki ilk bekleyiş
 * dmg: sana • foe, poise: rakibe (bölümün rakip gücüyle büyür) • again: içinde kalan rakip bu arayla yeniden yanar • plate: basılınca tetiklenir (yarıçap)
 * slow: vurmaz, üstündekini ağırlaştırır: seni yürürken, rakibi her hareketinde */
export const TRAPS = freeze({
  diken: { get ad() { return txt('tuning.diken.ad'); }, r: 66, warn: 0.85, live: 0.3, rest: 2.2, first: 1.6, dmg: 13, foe: 28, poise: 44, push: 130, again: 9 },
  buz: { get ad() { return txt('tuning.buz.ad'); }, r: 100, slow: 0.65, first: 0 },
  yildirim: { get ad() { return txt('tuning.yildirim.ad'); }, plate: 40, blast: 98, warn: 0.8, live: 0.2, rest: 3, first: 1.8, dmg: 14, foe: 34, poise: 60, push: 90, again: 9 },
  ates: { get ad() { return txt('tuning.ates.ad'); }, len: 290, half: 36, warn: 0.95, live: 1.4, rest: 2.4, first: 1.8, dmg: 11, foe: 14, poise: 16, push: 60, again: 0.6 }
});

/* ==================== DENEMELER ==================== */
/* Antrenmanın odaları. Oda = dalgalar; dalga = rol listesi • traps: her odanın tuzakları • show: seçim kartında rakiplerin yerine tuzaklar görünür */
const H = 'hamleci', O = 'okcu', K = 'kalkanli';
export const LEVELS = freeze({ kolay: { get ad() { return txt('tuning.kolay.ad'); }, base: 0 }, orta: { get ad() { return txt('tuning.orta.ad'); }, base: 0.3 }, zor: { get ad() { return txt('tuning.zor.ad'); }, base: 0.65 } });
export const TRIALS = freeze({
  karma: { get ad() { return txt('tuning.karma.ad'); }, rooms: [[[H], [H, H]], [[H, H], [H, H]], [[O], [H, O]], [[H, H, O], [H, O]], [[K], [K, H]], [[K, O], [H, H, O]], [[H, H, K], [O, O, H]], [[H, H, O, K], [H, H, O, O], [K, K]]], traps: [[], [], [], [], ['diken'], ['buz', 'diken'], ['yildirim', 'diken'], ['ates', 'yildirim', 'diken']] },
  hamleci: { get ad() { return txt('tuning.hamleci.ad.2'); }, rooms: [[[H]], [[H, H]], [[H, H], [H, H, H]], [[H, H, H], [H, H, H, H]]] },
  okcu: { get ad() { return txt('tuning.okcu.ad.2'); }, rooms: [[[O]], [[O, O]], [[O, O], [O, O, O]], [[O, O, O], [O, O, O, O]]] },
  kalkanli: { get ad() { return txt('tuning.kalkanli.ad.2'); }, rooms: [[[K]], [[K, K]], [[K, K], [K, K]], [[K, K, K], [K, K]]] },
  tuzakli: { get ad() { return txt('tuning.tuzakli.ad'); }, rooms: [[[H], [H, H]], [[H, H], [O, H]], [[K, H], [H, H, O]], [[H, H, O], [K, H, H]]], traps: [['diken'], ['diken', 'buz'], ['yildirim', 'diken'], ['ates', 'yildirim', 'buz']], show: 'traps' }
});
export const ROOM = freeze({ ramp: 0.25, heal: 0.18, intro: 0.7, clear: 1.5, next: 1 }); // ramp: son odanın ek baskısı • heal: canın payı • next: bu kadar rakip kalınca yeni dalga gelir
