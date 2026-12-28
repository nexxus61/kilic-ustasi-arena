/* ============================================================================
 * data.js — Değişmeyen oyun verisi (kostüm, demirci, rün, düşman, tuzak, paket).
 * Hiçbir modülü import etmez; bağımlılık grafiğinin en altındadır.
 * ==========================================================================*/

export const ARENA_W = 2200;
export const ARENA_H = 1400;
export const PLAYER_R = 18; // oyuncunun yarıçapı: uyarılar, gövdenin değdiği yeri de kapsar
export const MAX_STAGE = 200;
export const WAVES_PER_STAGE = 2;

/* Oyunun (state.js, game.js) ve kart metinlerinin ORTAK sayıları: metin ile gerçek etki ayrışmasın. */
export const forgeDmg = lv => (22 + lv * 4.2) * (1 + lv * 0.04);
export const forgeSpd = lv => 250 + lv * 9.5;
export const forgeHp = lv => 115 + lv * 24;
export const forgeCrit = lv => 0.08 + lv * 0.03;
export const SWING_DPS = 4.797;                        // aralıksız 3'lü kombonun saniyedeki hasarı (kılıç hasarının katı)
export const SPIN_RADIUS = { base: 145, pull: 180 };   // pull: Çekim Kasırgası ustalığıyla
export const FREEZE_ATK_SPEED = 1.3;                   // Zaman Dondurma sürerken saldırı hızı çarpanı
export const SLOW_FACTOR = 0.55;                       // Kırağı Rünü'nün hız çarpanı (ağır rakipler: AI_TUNING.tank.slowFactor)
export const CRIT_CAP = 0.85;                          // toplam kritik şansının üst sınırı
export const CRIT_CARD_STEP = 0.12;                    // Ölümcül Darbe kartının kademe başına kattığı kritik şansı
export const WIDE_CARD = 1.14;                         // Geniş Yay kartının kademe başına menzil çarpanı
export const SPIN_DMG = { base: 2.1, pull: 2.7 };      // DÖN hasarı (kılıç hasarının katı)
export const PULL_GUARD = 0.45;                        // Çekim Kasırgası: rakipler dibine gelirken dokunulmazlık (sn)
/* Kan Kılıcı: kritik başına can, saniyede geri gelen hak ve birikebilen en çok hak (maksimum canın oranı).
 * Sınır olmasaydı yüksek kritikle can, alınan hasardan hızlı dolardı. */
export const LIFESTEAL = { hit: 0.04, perSec: 0.06, pool: 0.09 };
export const IRON_WILL_CUT = 0.12;                     // Demir İrade: bölümlerde alınan her hasardan düşen oran (düelloda DUEL.ironWillCut)
export const FREEZE_TIME = 5;                          // Zaman Dondurma süresi (sn)
/* Altın: Bereket seviyeleri toplanır; Midas Mührü ve Altın Ustalığı bu toplamın üstüne ayrı ayrı çarpılır.
 * `late`: 20. seviyeden sonraki seviyelerin payı daha büyüktür, yoksa bedelini çıkarmazlar. */
export const GOLD_STEP = { from: 20, base: 0.12, late: 0.18 };
export const forgeGold = lv => Math.min(lv, GOLD_STEP.from) * GOLD_STEP.base + Math.max(0, lv - GOLD_STEP.from) * GOLD_STEP.late;
export const GOLD_BONUS = 1.25;
/* Kıyamet Meteoru: her rakibe bir meteor düşer; `radius` içindeki rakip mermileri de yok olur. */
export const METEOR = { dmg: 8, mirrorDmg: 3, radius: 122, stun: 1.5, bossStun: 0.75 };

/* ==================== AYNA DÜELLOSU ==================== */
/* Rakibin aklı (mirror.js). Sütunlar: Acemi, Kalfa, Usta, Profesyonel, Durdurulamaz, GERÇEK Ayna; null: o kademe kullanmaz. */
export const MIRROR_AI = {
  sec:    [7, 13, 16, 18, 21, 32],              // canı: oyuncunun aralıksız vuruşuyla kaç saniyede biter
  hits:   [14, 9.6, 7.7, 7.3, 6.7, 8.6],         // oyuncu kaç kesikte düşer
  wind:   [0.62, 0.50, 0.44, 0.40, 0.34, 0.34], // kesik uyarısı
  rec:    [0.95, 0.70, 0.57, 0.50, 0.42, 0.36], // kombodan sonra verdiği açık
  cd:     [1.30, 0.95, 0.80, 0.70, 0.58, 0.48],
  combo:  [1, 2, 3, 3, 3, 3],
  spd:    [0.62, 0.72, 0.82, 0.90, 0.96, 1.00], // oyuncunun hızına oranı
  keep:   [100, 120, 145, 160, 170, 175],       // saldırmazken koruduğu mesafe
  dodge:  [0, 0.10, 0.22, 0.34, 0.45, 0.55],    // 2. darbeden sonra ATIL ile çıkma olasılığı
  dashCd: [null, 6.5, 5.2, 4.2, 3.5, 3.0],
  spinCd: [null, 10, 8, 6.8, 5.8, 5.0],
  ultCd:  [null, null, 24, 20, 17, 15],
  poiseFrom: 2,      // bundan önceki kademelerde oyuncunun 3. darbesi hazırlığı böler
  linkWind: 0.44,    // kombonun devam kesiklerinde en kısa uyarı
  floor: 0.6,        // eski anlık görüntü, güncel gücün bu oranının altında kalmaz
  trueHp: 1.25,
  ease: 0.55,        // 100. bölümden önceki aynalar daha yumuşak vurur
  late: 0.25,        // 100. bölümden sonrakiler daha sert
  /* Kesik: ayna `step` kadar ileri atılır; dilimin yarı açısı `half`. `near` kadar yakındaki oyuncuya her yönden değer. */
  cut: { reach: 96, finisher: 115, step: 14, half: 0.95, near: 42 },
  spin: { wind: 0.62, dmg: 1.35, radius: 145 },
  meteor: { wind: 1.0, dmg: 2, radius: 120 },
  clones: { n: 4, first: 0.9, gap: 0.95, dmg: 0.55 }
};
/* Zaman Çarpıtma: aynanın dondurma ultisi. Oyuncu hiç kilitlenmez; darbe alır (`dmg`: aynanın kesiğinin katı) ve yavaşlar. */
export const WARP = { wind: 0.80, radius: 250, time: 2, move: 0.55, atk: 0.75, dmg: 1.0 };
/* Kılıç Çarpışması: aynanın kesiği inmeden önceki son an. touch: parmağın gecikme payı; gap: önceki savuruştan beri geçmesi gereken süre. */
export const CLASH = { window: 0.12, touch: 0.05, gap: 0.30, cd: 1.2, stagger: 0.55, invuln: 0.20, stop: 0.04, next: 0.10 };
export const clashWindow = touch => CLASH.window + (touch ? CLASH.touch : 0);
/* Düelloya özel kurallar. passiveCap: tek bir gölge yeteneğinin götürebileceği en çok can (maksimum canın oranı).
 * ironWillCut: Demir İrade'nin düellodaki hasar azaltması; 0, çünkü `hits` onsuz ayarlandı (kalkanı aynen gelir).
 * costumeGuard: Gölge İmparatoru'nun perdesi ile Hiçlik Hükümdarı'nın can yenilemesinin düellodaki payı. */
export const DUEL = { passiveCap: 0.12, lifesteal: 0.4, freeze: 2, ironWillCut: 0, costumeGuard: 0 };
/* Savaş DNA'sının yorumu: ortalama oyuncunun atılma/saldırı ve kasırga/saldırı oranı, sahte vuruş sayısı ve uç sınırlar.
 * Sahte vuruşlar, az oynamış oyuncunun birkaç hareketinden uç bir profil çıkmasını önler. */
export const DNA_NORM = { dash: 0.08, spin: 0.055, prior: 400, min: 0.6, max: 1.6, strong: 1.2 };

const pctOver = ratio => Math.round((ratio - 1) * 100);
const dec1 = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const pct = ratio => Math.round(ratio * 100);

/* ==================== 1–200 DENGE EĞRİSİ ==================== */
/* Temel formülün üstüne gelen çarpanlar: [bölüm, çarpan]. Aradaki bölümler doğrusal hesaplanır.
 * Rakip sayısı, altın ve tuzak hasarı bu eğriden etkilenmez. dmg'nin 199 → 200 düşüşü bilerek: finalin zorluğu kendi ayarındadır. */
export const STAGE_CURVE = {
  hp:  [[1, 1], [12, 1], [25, 1.10], [45, 1.40], [70, 1.70], [130, 1.90], [180, 1.75], [200, 1.70]],
  dmg: [[1, 1], [59, 1], [65, 1.11], [70, 1.11], [130, 0.95], [160, 0.865], [180, 0.815], [199, 0.77], [200, 0.67]],
  spd: [[1, 1], [70, 1], [130, 1.12], [180, 1.20], [200, 1.25]]
};
export function curveAt(points, stage) {
  for (let i = 1; i < points.length; i++) {
    const [a, from] = points[i - 1], [b, to] = points[i];
    if (stage <= b) return from + (to - from) * Math.max(0, stage - a) / (b - a);
  }
  return points[points.length - 1][1];
}
export const enemyHpScale = stage =>
  (1 + (stage - 1) * 0.078 + Math.pow(Math.max(0, stage - 16), 1.22) * 0.026) * curveAt(STAGE_CURVE.hp, stage);
export const enemyDmgScale = stage => (1 + stage * 0.042) * curveAt(STAGE_CURVE.dmg, stage);
export const enemySpdScale = stage => curveAt(STAGE_CURVE.spd, stage);

/* Boss canı: bütün bosslarda `base`, ana bosslarda ayrıca bölüm çarpanı. Ara bossların canı doğrudan ENEMIES'tedir. */
const BOSS_HP = { base: 0.74, main: { 20: 2.2, 80: 2.6, 100: 2.6, 160: 2.6, 200: 1.64 } };
export const bossHpScale = stage => BOSS_HP.base * (BOSS_HP.main[stage] || 1);

/* Boss öfkesi: can bu oranın altına inince saldırı araları kısalır. */
export const BOSS_RAGE = { at: 0.5, shotCd: 0.70, slamCd: 0.75 };
export const isEnraged = en => en.ai === 'boss' && en.hp < en.maxHp * BOSS_RAGE.at;

/* Kararlılık: art arda yenilen oyuncunun aldığı hasar azalır; ilk yenilgi sayılmaz, her zafer sayacı düşürür.
 * `late`: son bölümlerde tavan yükselir, yoksa 200. boss acemiye aşılmaz bir duvar olur. */
export const RESOLVE = { step: 0.07, max: 0.45, win: 0.34, shownAt: 2, late: { from: 180, max: 0.60 } };
export const resolveCut = (losses, stage) =>
  Math.min(stage >= RESOLVE.late.from ? RESOLVE.late.max : RESOLVE.max, RESOLVE.step * Math.max(0, losses - 1));

/* Bölge finalleri: bölüm sonunda koşu kartlarını kaybetmeden Demirci'ye uğranabilir. */
export const FORGE_STOPS = [40, 80, 120, 160];

/* Arena temaları: 40 bölümde bir değişir (görünümleri draw-arena.js'te). Ayna Düellosu'nun kendi arenası vardır. */
export const ARENAS = [
  { from: 1, name: 'Taş Avlu' }, { from: 41, name: 'Buzul Tapınak' }, { from: 81, name: 'Kızıl Hisar' },
  { from: 121, name: 'Gölge Mahzen' }, { from: 161, name: 'Altın Zirve' }
];
export function arenaAt(stage) {
  let i = ARENAS.length - 1;
  while (i > 0 && stage < ARENAS[i].from) i--;
  return i;
}

/* fx: kesiğin ana rengi, fx2: ikinci rengi. Görünüm draw-hero.js'te, özel yetenek ve seviyeler costumes.js'tedir. */
export const SKINS = [
  { id:0, name:'Acemi Gezgin', price:0, tier:'Temel', fx:'#cfd6de', fx2:'#8f97a1', desc:'Yol tozuna bulanmış pelerin, deri başlık ve sade çelik kılıç.' },
  { id:1, name:'Demir Muhafız', price:600, tier:'Nadir', fx:'#7ecbff', fx2:'#ffffff', desc:'Tüylü kapalı miğfer, plaka zırh ve geniş muhafız kılıcı.' },
  { id:2, name:'Kızıl Samuray', price:2000, tier:'Destansı', fx:'#ff4b5c', fx2:'#ffb3c1', desc:'Hilal boynuzlu kabuto, kızıl zırh ve ince katana.' },
  { id:3, name:'Zümrüt Avcı', price:5000, tier:'Destansı', fx:'#3cd070', fx2:'#a8ff78', desc:'Yaprak kapüşon, orman pelerini ve yaprak biçimli kılıç.' },
  { id:4, name:'Fırtına Şövalyesi', price:12000, tier:'Efsanevi', fx:'#48d1ff', fx2:'#fff275', desc:'Kanatlı mavi miğfer ve şimşek gibi kırılan kılıç.' },
  { id:5, name:'Cehennem Lordu', price:28000, tier:'Efsanevi', fx:'#ff5500', fx2:'#ffdd33', desc:'Alev taçlı boynuzlar, lav çatlaklı zırh ve dalgalı alev kılıcı.' },
  { id:6, name:'Gölge İmparatoru', price:60000, tier:'Mitik', fx:'#b06cff', fx2:'#ff4fd8', desc:'Dikenli karanlık taç, gölge duman ve çift hilal kılıç.' },
  { id:7, name:'Kozmik İlah', price:80000, tier:'İlahi', fx:'#60f5ff', fx2:'#ff7ae5', desc:'Gezegen halkası, yıldızlı kaftan ve kristal kılıç.' },
  { id:8, name:'Güneş Ejderi', price:130000, tier:'Ebedi', fx:'#ffbe2e', fx2:'#ff5924', desc:'Altın ejder miğferi, kanatlar, güneş kursu ve kor kılıcı.' },
  { id:9, name:'Hiçlik Hükümdarı', price:200000, tier:'Aşkın', fx:'#e879f9', fx2:'#38bdf8', desc:'Prizma halesi, hiçlik gözü ve kırık boyutlardan dövülmüş kılıç.' }
];

export const FORGE_ITEMS = [
  { key:'dmg',  name:'⚔️ Kılıç Keskinliği', desc:'Temel kılıç ve yetenek hasarını artırır.', base:75,  mult:1.33, max:30, val:lv=>`+%${pctOver(forgeDmg(lv)/forgeDmg(0))} Hasar` },
  { key:'hp',   name:'🛡️ Zırh Dayanıklılığı',desc:'Maksimum can puanını kalıcı artırır.',    base:70,  mult:1.32, max:30, val:lv=>`+${forgeHp(lv)-forgeHp(0)} Can` },
  { key:'spd',  name:'👟 Çeviklik',          desc:'Hareket ve atılma hızını güçlendirir.',   base:90,  mult:1.44, max:15, val:lv=>`+%${dec1((forgeSpd(lv)/forgeSpd(0)-1)*100)} Hız` },
  { key:'crit', name:'💥 Kritik Ustalığı',   desc:'2x hasar vuran kritik vuruş şansı.',      base:110, mult:1.40, max:20, val:lv=>`%${pct(forgeCrit(lv))} Kritik` },
  { key:'regen',name:'💚 Yaşam Özü',         desc:'Savaş sırasında saniyede can yeniler.',   base:105, mult:1.44, max:20, val:lv=>`+${dec1(lv*0.6)}/sn` },
  { key:'gold', name:'🪙 Altın Bereketi',    desc:'Rakip ve bölüm altınlarını katlar.',      base:120, mult:1.38, max:25, late:{ from:20, mult:1.05 }, val:lv=>`+%${pct(forgeGold(lv))} Altın` },
  { key:'cdr',  name:'🌀 Odaklanma',         desc:'Atılma, Kasırga ve Ulti beklemesini azaltır.', base:135, mult:1.48, max:15, val:lv=>`-%${lv*3} Bekleme` }
];
/* Sv. lv → lv+1 bedeli. `late`: bu seviyeden sonra bedel daha yavaş büyür (son ucuz bedelin üstüne). */
export function forgeCost(it, lv) {
  const { from = Infinity, mult = 1 } = it.late || {};
  return Math.round(lv < from ? it.base * Math.pow(it.mult, lv) : it.base * Math.pow(it.mult, from - 1) * Math.pow(mult, lv - from + 1));
}

export const RUNES = [
  { id:'flame_edge', name:'🔥 Kor Tılsımı', price:1600, desc:'Vuruşlarda ekstra yanma hasarı (%15) verir.' },
  { id:'frost_ring', name:'❄️ Kırağı Rünü', price:3400, desc:`Vurduğun düşmanları ve ayna rakibini 2 sn boyunca %${Math.round((1 - SLOW_FACTOR) * 100)} yavaşlatır.` },
  { id:'crit_arc',   name:'⚡ Yıldırım Mührü', price:7500, desc:'Kritik vuruşlar yakındaki en fazla 3 rakibe zincirleme şimşek sıçratır (%50 → %35 → %25 hasar).' },
  { id:'vamp_gem',   name:'🩸 Kan Yakutu', price:16000, desc:'Rakibe isabet eden her 8. kılıç vuruşunda maksimum canının %6’sını yeniler.' },
  { id:'guard_orb',  name:'🛡️ Kalkan Küresi', price:32000, desc:'Her dalga ve Ayna Düellosu başında kalkanını 30 puana yeniler.' },
  { id:'midas_seal', name:'👑 Midas Mührü', price:65000, desc:`Rakip ve bölüm altınlarının tamamını, öbür altın bonuslarının üstüne kalıcı +%${pctOver(GOLD_BONUS)} artırır.` }
];

/* Yıldırım Mührü zinciri: her halka bir önceki hedeften en fazla `range` uzağa sıçrar. */
export const CRIT_ARC = { range: 230, falloff: [0.50, 0.35, 0.25] };

/* Kalkan kaynakları (her dalga ve Ayna Düellosu başında yenilenir). */
export const GUARD_ORB_SHIELD = 30;
export const IRON_WILL_SHIELD = 25;

/* Yapı ustalıkları. İnfazcı: `below` canının altındaki rakibe vuruş çarpanı. Rüzgâr Siperi: `cut` kasırga beklemesinden düşen oran. */
export const EXECUTE = { below: 0.35, mult: 1.35, boss: 1.15 };
export const COMBO_FURY = { every: 10, step: 0.04, max: 0.20 };
export const WIND_GUARD = { cut: 0.25 };
export const LAST_BREATH = { heal: 0.30, safe: 1.5 };

/* Altı hak, on ustalık: 175. bölümden sonra da herkesin yapısı ayrıdır. */
export const MASTERY_MILESTONES = [25, 50, 75, 125, 150, 175];
export const MASTERY_POOL = [
  { id:'sword_wave', name:'🌊 Kılıç Şok Dalgası', desc:'3. kombo darbesi ileriye delici enerji dalgası fırlatır.' },
  { id:'dash_nova',  name:'⚡ Atılma Patlaması',  desc:'Atılma bitişinde etrafındaki düşmanlara alan hasarı verir.' },
  { id:'spin_pull',  name:'🌀 Çekim Kasırgası',   desc:`Kasırga menzili %${pctOver(SPIN_RADIUS.pull/SPIN_RADIUS.base)} büyür, ${dec1(SPIN_DMG.pull)} kat hasar vurur ve rakipleri içine çeker; dönerken ${PULL_GUARD.toLocaleString('tr-TR')} sn hasar almazsın.` },
  { id:'lifesteal',  name:'🩸 Kan Kılıcı',        desc:`Kritik vuruşlar maksimum canının %${pct(LIFESTEAL.hit)}’ünü yeniler (saniyede en fazla %${pct(LIFESTEAL.perSec)}). Ayna Düellosu'nda etkisi %${pct(DUEL.lifesteal)}.` },
  { id:'double_gold',name:'👑 Altın Ustalığı',    desc:`Rakip ve bölüm altınlarının tamamı, öbür altın bonuslarının üstüne kalıcı +%${pctOver(GOLD_BONUS)} artar.` },
  { id:'iron_will',  name:'🛡️ Demir İrade',       desc:`Bölümlerde aldığın tüm hasar %${pct(IRON_WILL_CUT)} azalır; her dalga ve Ayna Düellosu başında +${IRON_WILL_SHIELD} koruyucu kalkan kazanırsın.` },
  { id:'executioner',name:'🎯 İnfazcı',           desc:`Canı %${pct(EXECUTE.below)}’un altına inen rakibe her vuruşun %${pctOver(EXECUTE.mult)} daha sert iner (boss ve ayna rakibine %${pctOver(EXECUTE.boss)}).` },
  { id:'combo_fury', name:'🔥 Kombo Öfkesi',      desc:`Kombonun her ${COMBO_FURY.every} vuruşu hasarını +%${pct(COMBO_FURY.step)} artırır, en çok +%${pct(COMBO_FURY.max)}. Kombo kopunca sıfırlanır.` },
  { id:'wind_guard', name:'🌪️ Rüzgâr Siperi',     desc:`Kasırga, alanındaki rakip mermilerini savurup yok eder; beklemesi %${pct(WIND_GUARD.cut)} kısalır.` },
  { id:'last_breath',name:'✨ Son Nefes',          desc:`Her bölümde bir kez, seni düşürecek darbede %${pct(LAST_BREATH.heal)} canla ayakta kalır ve ${LAST_BREATH.safe.toLocaleString('tr-TR')} sn hasar almazsın. Ayna Düellosu'nda işlemez.` }
];

export const ULT_STAGE = 100; // Ulti seçimini açan bölüm
export const ULTS = [
  { id:'meteor', name:'☄️ Kıyamet Meteoru', cd:18, desc:`Arenadaki her düşmana ${METEOR.dmg} kat hasarlı dev bir meteor düşer; vurduğu rakibi ${dec1(METEOR.stun)} sn (boss: ${METEOR.bossStun.toLocaleString('tr-TR')} sn) sersemletir, geniş alanındaki rakip mermilerini yok eder. Ayna rakibine ${METEOR.mirrorDmg} kat vurur.` },
  { id:'freeze', name:'⏳ Zaman Dondurma',  cd:26, desc:`${FREEZE_TIME} sn boyunca düşmanları, mermileri ve tuzakları dondurur; donmuş hiçbir şey zarar vermez, %${pctOver(FREEZE_ATK_SPEED)} daha hızlı saldırırsın. Ayna rakibini en çok ${DUEL.freeze} sn durdurur.` },
  { id:'shadow', name:'👥 Gölge Ordusu',    cd:25, desc:'8 sn boyunca seninle savaşan 3 gölge şövalye çağırır.' }
];

/* Bölüm sonu koşu kartları. Her seçim bir kademedir; `max` kademeye ulaşan kart o koşuda bir daha
 * çıkmaz. Üst sınırlar: hasar 2,99x • hız 1,57x • +150 can ve +125 kalkan • menzil 1,69x • +%36 kritik.
 * Kritik kartı CRIT_CAP'e varınca daha erken dolar; metni bu yüzden game.js'te kalan paya göre yazılır. */
export const RUN_CARDS = [
  { id:'dmg',  max:6, title:'⚔️ Keskin Ağız',  desc:'Bu koşuda hasarın +%20 artar.',            apply: b => { b.dmg *= 1.2; } },
  { id:'spd',  max:4, title:'💨 Rüzgâr Adımı', desc:'Bu koşuda hareket hızın +%12 artar.',      apply: b => { b.spd *= 1.12; } },
  { id:'hp',   max:5, title:'❤️ Yaşam Pınarı', desc:'Bu koşuda Max Can +30 ve +25 Kalkan.',     apply: b => { b.bonusHp += 30; b.bonusShield += 25; } },
  { id:'wide', max:4, title:'🌙 Geniş Yay',    desc:`Bu koşuda kılıç menzilin +%${pctOver(WIDE_CARD)} büyür.`, apply: b => { b.wide *= WIDE_CARD; } },
  { id:'crit', max:3, title:'💥 Ölümcül Darbe', apply: b => { b.crit += CRIT_CARD_STEP; } }
];
/* Bütün kartlar dolunca sunulan yedek ödül: bölüm bonusunun bu oranı kadar altın. */
export const SPARE_GOLD_RATIO = 0.5;

export const SHOP_PACKS = [
  { name:'Tek Seferlik Başlangıç', gold:3500, old:'79 TL', price:'29 TL', badge:'YENİ OYUNCU' },
  { name:'Çırak Kesesi', gold:5000, old:'125 TL', price:'49 TL', badge:'%60 İNDİRİM' },
  { name:'Kolezyum Sandığı', gold:18000, old:'299 TL', price:'119 TL', badge:'%60 İNDİRİM' },
  { name:'Şampiyon Hazinesi', gold:55000, old:'599 TL', price:'239 TL', badge:'%60 İNDİRİM' },
  { name:'İmparator Paketi', gold:140000, old:'1000 TL', price:'399 TL', badge:'%60 İNDİRİM' }
];

export const DAILY_REWARDS = [150, 300, 500, 800, 1200, 2000, 4000];
/* Günlük ödül ve görev altını en yüksek bölüme göre büyür: [bölüm, çarpan]. */
export const DAILY_SCALE = [[1, 1], [41, 2], [81, 4], [121, 6], [161, 8]];
export const dailyScale = maxStage => DAILY_SCALE.filter(([from]) => maxStage >= from).pop()[1];
/* Gerçek reklam ağı bağlanana kadar "Ödüllü Reklam" önizlemesinin günlük hakları. */
export const AD_LIMITS = { double: 3, revive: 2 };
/* Yenilgi ekranındaki harcama ipucu: bu bölümler arasında, harcanan altının kostüme giden payı uçtaysa görünür. */
export const SPEND_HINT = { from: 20, to: 40, min: 2000, low: 0.04, high: 0.60 };
export const QUEST_DEFS = [
  { id:'kills',  name:'⚔️ Arena Avcısı',    desc:'Bugün 20 rakip yen.',       target:20, reward:250 },
  { id:'stages', name:'🏛️ Bölüm Fatihi',    desc:'Bugün 2 bölüm tamamla.',    target:2,  reward:400 },
  { id:'combo',  name:'🔥 Kombo Ustası',    desc:'Tek seferde 15x kombo yap.',target:15, reward:350 }
];

/* Rakipler. Kimlik dizideki sıradır ve değişmez (kayıttaki tanıtımlar onu tutar); yeni rakip sona eklenir.
 * Arayüzdeki tüm sayılar bu dizinin uzunluğundan okunur. `mid`: ara boss. */
export const ENEMIES = [
  { id:0,  stage:1,   name:'Piyade Haydut',     hp:44,   dmg:8,  spd:106, r:16, col:'#b05a46', ai:'melee'  },
  { id:1,  stage:4,   name:'Kızıl Okçu',        hp:36,   dmg:10, spd:92,  r:15, col:'#d94848', ai:'ranged' },
  { id:2,  stage:8,   name:'Kalkanlı Muhafız',  hp:94,   dmg:12, spd:74,  r:20, col:'#6a7d96', ai:'tank'   },
  { id:3,  stage:12,  name:'Gölge Suikastçı',   hp:50,   dmg:15, spd:154, r:14, col:'#6e3b9e', ai:'dasher' },
  { id:4,  stage:16,  name:'Alev Büyücüsü',     hp:58,   dmg:16, spd:84,  r:16, col:'#e86a24', ai:'mage'   },
  { id:5,  stage:20,  name:'Arena Şampiyonu',   hp:265,  dmg:20, spd:96,  r:28, col:'#c9972c', ai:'boss'   },
  { id:6,  stage:26,  name:'Kemik Mızrakçı',    hp:80,   dmg:17, spd:118, r:16, col:'#d4cbb8', ai:'dasher' },
  { id:7,  stage:32,  name:'Zehir Simyacısı',   hp:74,   dmg:18, spd:88,  r:16, col:'#45a854', ai:'ranged' },
  { id:8,  stage:40,  name:'Buz Cadısı',        hp:88,   dmg:19, spd:90,  r:17, col:'#4cc3e6', ai:'mage'   },
  { id:9,  stage:48,  name:'Çekiçli Dev',       hp:205,  dmg:26, spd:66,  r:25, col:'#8a6042', ai:'tank'   },
  { id:10, stage:56,  name:'Kan Vampiri',       hp:110,  dmg:22, spd:145, r:16, col:'#9c193c', ai:'dasher' },
  { id:11, stage:64,  name:'Yıldırım Rahibi',   hp:115,  dmg:24, spd:94,  r:17, col:'#3c8ce7', ai:'mage'   },
  { id:12, stage:72,  name:'Obsidyen Golem',    hp:300,  dmg:28, spd:62,  r:27, col:'#3c3947', ai:'tank'   },
  { id:13, stage:80,  name:'Karanlık Lord',     hp:550,  dmg:30, spd:106, r:30, col:'#591d7a', ai:'boss'   },
  { id:14, stage:90,  name:'Lav İblisi',        hp:160,  dmg:29, spd:122, r:19, col:'#ff4d1c', ai:'dasher' },
  { id:15, stage:100, name:'Kolezyum İmparatoru',hp:800, dmg:34, spd:112, r:32, col:'#e8b923', ai:'boss'   },
  { id:16, stage:112, name:'Ruh Biçici',        hp:180,  dmg:32, spd:148, r:18, col:'#38d9a9', ai:'dasher' },
  { id:17, stage:124, name:'Kristal Okçu',      hp:155,  dmg:34, spd:105, r:16, col:'#66d9e8', ai:'ranged' },
  { id:18, stage:136, name:'Fırtına Titanı',    hp:430,  dmg:38, spd:76,  r:28, col:'#4c6ef5', ai:'tank'   },
  { id:19, stage:148, name:'Kaos Büyücüsü',     hp:215,  dmg:38, spd:98,  r:18, col:'#d6336c', ai:'mage'   },
  { id:20, stage:160, name:'Ejder Şövalyesi',   hp:1120, dmg:42, spd:116, r:32, col:'#c92a2a', ai:'boss'   },
  { id:21, stage:174, name:'Hiçlik Gezgini',    hp:260,  dmg:44, spd:160, r:18, col:'#7950f2', ai:'dasher' },
  { id:22, stage:188, name:'Güneş Muhafızı',    hp:500,  dmg:46, spd:92,  r:25, col:'#f08c00', ai:'tank'   },
  { id:23, stage:200, name:'Ebedi Kolezyum İlahı',hp:2200,dmg:54,spd:124, r:36, col:'#ffd43b', ai:'boss'   },
  { id:24, stage:40,  name:'Taş Avlu Muhafızı', hp:1050, dmg:20, spd:104, r:29, col:'#8f97a8', ai:'boss', mid:true },
  { id:25, stage:60,  name:'Buzul Bekçisi',     hp:1170, dmg:26, spd:110, r:29, col:'#7fdcff', ai:'boss', mid:true },
  { id:26, stage:120, name:'Kızıl Komutan',     hp:2050, dmg:36, spd:122, r:30, col:'#e0314b', ai:'boss', mid:true },
  { id:27, stage:140, name:'Mahzen Gölgesi',    hp:2100, dmg:39, spd:124, r:30, col:'#7a5cff', ai:'boss', mid:true },
  { id:28, stage:180, name:'İlahi Muhafız',     hp:2700, dmg:47, spd:130, r:33, col:'#ffe08a', ai:'boss', mid:true }
];

/* Rakip davranış ayarları (game.js içindeki yapay zekâ bunları okur). */
export const AI_TUNING = {
  dasher: {
    windup: 0.40,      // nişan çizgisinin göründüğü hazırlık süresi
    lockAt: 0.14,      // hazırlığın son kaç saniyesinde yön kilitlenir
    lunge: 0.24,       // hamle süresi
    lungeSpeed: 4.2,   // hamle hız çarpanı
    recover: 0.50,     // hamle sonrası sersemleme (savunmasız)
    recoverSpeed: 0.3,
    cooldown: 1.7
  },
  /* Okçu ve büyücü yalnızca bu mesafede ve ekranın `edge` kadar içindeyken nişan alır; görünmeden önce sayacı `hold`da bekler,
   * böylece nişan çizgisi (windupOf) her atıştan önce ekranda görünür. */
  shooter: { range: 620, edge: 24, hold: 0.6 },
  tank: {
    armor: 0.70,       // alınan hasarın çarpanı (%30 azaltma)
    slowFactor: 0.80,  // yavaşlatmaya direnç (diğerleri 0.55)
    pullFactor: 0.12,  // Çekim Kasırgası'na direnç (diğerleri 0.35)
    knockback: 420     // çarpınca oyuncuyu itme hızı
  },
  boss: {
    ringCd: 2.8,       // mermi halkası aralığı
    slamCd: 5.5,       // alan saldırısı aralığı
    slamFirst: 3.2,
    slamWindup: 0.95,  // kaçış için uyarı süresi
    slamReach: 150,    // yarıçap: slamRadius()
    slamRange: 430,    // oyuncu bu mesafedeyse saldırır
    slamDmg: 1.35,
    ringShots: 8
  },
  /* Boss hamlesi: atılganınkinden uzun menzilli; bu yüzden uyarısı ve sonrasındaki sersemliği de uzundur. */
  bossDash: { windup: 0.62, lockAt: 0.16, lunge: 0.30, lungeSpeed: 5.4, recover: 0.90, recoverSpeed: 0.2, cooldown: 3.6 }
};
/* Hamle yapan rakibin ayarları: atılgan veya ara boss. */
export const dashTuning = en => (en.ai === 'boss' ? AI_TUNING.bossDash : AI_TUNING.dasher);
/* Tek hamlede alınan yol (uyarı çizgisi ve hamle kararı aynı değeri kullanır). */
export function lungeLength(en) {
  const t = dashTuning(en);
  return en.spd * t.lungeSpeed * t.lunge;
}

/* Boss saldırı düzeni. Yazılmayan alan ana bossların düzenidir: 8'li mermi halkası + yer sarsıntısı.
 * fan: halka yerine oyuncuya yelpaze atılan mermi sayısı; dashes: art arda hamle sayısı (0: hamle yok);
 * kite: dibe girmez, geri çekilerek atar; shove: değince geri iter; chill: sarsıntısı kaç saniye yavaşlatır.
 * slamLead: Kırağı tuzağının açık olduğu bölümlerde ek kaçış süresi. Yavaşlamış, Çeviklik'i 0 olan oyuncu
 * (saniyede 155 birim) bossun dibinden alanın dışına ancak bununla çıkabilir. */
const MAIN_BOSS = { fan: 0, spread: 0, slam: true, slamLead: 0, dashes: 0, kite: false, shove: false, chill: 0, label: null };
const BOSS_KITS = {
  13: { slamLead: 0.12 },
  24: { fan: 5, spread: 0.24, slamLead: 0.12, shove: true, label: '👑 Ara Boss: 5’li taş yelpazesi + yer sarsıntısı, çarpınca iter.' },
  25: { fan: 7, spread: 0.20, kite: true, slamLead: 0.12, chill: 1.2, label: '👑 Ara Boss: 7’li buz yelpazesi + yavaşlatan buz sarsıntısı.' },
  26: { slam: false, dashes: 1, label: '👑 Ara Boss: nişan çizgili uzun hamle + 8 yönlü mermi halkası.' },
  27: { fan: 5, spread: 0.30, slam: false, dashes: 2, label: '👑 Ara Boss: art arda iki hamle + 5’li gölge yelpazesi.' },
  28: { dashes: 1, label: '👑 Ara Boss: mermi halkası + yer sarsıntısı + nişan çizgili hamle.' }
};
const KIT_OF = ENEMIES.map(e => (e.ai === 'boss' ? { ...MAIN_BOSS, ...BOSS_KITS[e.id] } : null));
export const bossKit = id => KIT_OF[id];
/* Sarsıntının hasar verdiği yarıçap; uyarı, dalga ve tanıtım sahnesi de bunu çizer. */
export const slamRadius = en => en.r + AI_TUNING.boss.slamReach + PLAYER_R * 0.5;
export const slamWindup = id => AI_TUNING.boss.slamWindup + KIT_OF[id].slamLead;

const AI_LABELS = {
  melee:  '⚔️ Yakın dövüş: doğrudan üstüne yürür.',
  ranged: '🏹 Menzilli: mesafesini korur, tek mermi atar.',
  mage:   '🔮 Büyücü: mesafesini korur, üçlü yelpaze atar.',
  tank:   '🛡️ Ağır: %30 az hasar alır, yavaşlatmaya dirençli, çarpınca iter.',
  dasher: '💨 Atılgan: nişan alıp kısa hamle yapar, sonra sersemler.',
  boss:   '👑 Boss: mermi halkası + periyodik yer sarsıntısı (alan saldırısı).'
};
/* İlk kesim ödülü: her bossun ilk yenilişinde bir kez verilir, altın çarpanlarından etkilenmez. */
export const BOSS_FIRST_CLEAR = { 20: 1500, 40: 3000, 60: 6000, 80: 10000, 100: 15000, 120: 18000, 140: 22000, 160: 28000, 180: 32000, 200: 45000 };
export const styleOf = e => bossKit(e.id)?.label || AI_LABELS[e.ai];
/* Rehber ve admin listeleri: çıkış sırasına göre. */
export const ENEMIES_BY_STAGE = [...ENEMIES].sort((a, b) => a.stage - b.stage || a.id - b.id);

/* Tuzaklar. `tag`: HUD'daki kısa ad. */
export const TRAPS = [
  { id:0,  stage:5,   cd:10, name:'Yerden Dikenler', tag:'Diken',    col:'#d94848', kind:'spike',  desc:'Oyuncunun yakınında çelik dikenler fışkırır.' },
  { id:1,  stage:18,  cd:13, name:'Duvar Alevi',     tag:'Alev',     col:'#ff6b2b', kind:'flame',  desc:'Arena boyunca yatay alev hattı püskürür.' },
  { id:2,  stage:34,  cd:14, name:'Buzul Kırağı',    tag:'Kırağı',   col:'#48d1ff', kind:'frost',  desc:'Yerde donmuş alan açılır; yavaşlatır ve hasar verir.' },
  { id:3,  stage:52,  cd:16, name:'Meteor Yağmuru',  tag:'Meteor',   col:'#ff922b', kind:'meteor', desc:'Geniş alana dev meteor çarpar.' },
  { id:4,  stage:70,  cd:15, name:'Testere Çarkı',   tag:'Testere',  col:'#ced4da', kind:'saw',    desc:'Duvarlardan seken keskin testere çarkı.' },
  { id:5,  stage:88,  cd:17, name:'Fırtına Şimşeği', tag:'Şimşek',   col:'#ffe066', kind:'storm',  desc:'Arka arkaya 3 noktaya şimşek iner.' },
  { id:6,  stage:106, cd:15, name:'Zehir Gayzeri',   tag:'Zehir',    col:'#51cf66', kind:'poison', desc:'Uzun süre yerde kalan zehirli gaz bulutu.' },
  { id:7,  stage:124, cd:18, name:'Çekim Girdabı',   tag:'Girdap',   col:'#9775fa', kind:'vortex', desc:'Merkeze doğru çeken yerçekimi kuyusu.' },
  { id:8,  stage:142, cd:16, name:'Lazer Tarayıcı',  tag:'Lazer',    col:'#ff3864', kind:'laser',  desc:'Arenayı boydan boya kesen kızıl enerji ışını.' },
  { id:9,  stage:160, cd:18, name:'Deprem Çatlağı',  tag:'Deprem',   col:'#c28e5c', kind:'quake',  desc:'Genişleyen sismik şok halkası.' },
  { id:10, stage:178, cd:19, name:'Ruh Kapanı',      tag:'Kapan',    col:'#38d9a9', kind:'soul',   desc:'Daralan hayalet kapanı; atılarak dışına çık!' },
  { id:11, stage:192, cd:20, name:'Güneş Patlaması', tag:'Güneş',    col:'#ffd43b', kind:'solar',  desc:'3 noktada eşzamanlı güneş patlaması.' }
];

/* Bir bölümde açılmış tuzakların yalnızca en yeni MAX_ACTIVE_TRAPS tanesi çalışır. */
const MAX_ACTIVE_TRAPS = 3;
export function trapsAt(stage) { return TRAPS.filter(t => t.stage <= stage).slice(-MAX_ACTIVE_TRAPS); }
/* Tuzağın görüldüğü son bölüm: kendisinden sonraki 3. tuzak açılınca devreden çıkar. */
export function trapLastStage(trap) {
  const next = TRAPS[TRAPS.indexOf(trap) + MAX_ACTIVE_TRAPS];
  return next ? next.stage - 1 : MAX_STAGE;
}

export const MIRROR_LEVELS = [10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180];
export const MIRROR_UNLOCK_OFFSET = 15; // N. bölüm aynası, N+15. bölüme ulaşınca açılır
export const MIRROR_TIERS = ['Acemi', 'Kalfa', 'Usta', 'Profesyonel', 'Durdurulamaz'];

/* Gerçek Ayna: Online PvP'yi açan TEK koşul. Liste, kilit ve metinler buradan beslenir. */
export const TRUE_MIRROR = { level: 200, tier: 4, reward: 15000 };
export const PVP_UNLOCK_TEXT = `${TRUE_MIRROR.level}. bölümdeki Gerçek Ayna'yı yenince Online PvP açılır.`;

export function mirrorKey(level, tier) { return `${level}_${tier}`; }
/* Kademe başına ödül katsayısı. İlk üç kademe saniyeler sürer: paylarının bir kısmı bossların ilk kesim ödülüne taşındı. */
const MIRROR_PAY = [15, 30, 45, 100, 125];
export function mirrorReward(level, tier) {
  return level === TRUE_MIRROR.level ? TRUE_MIRROR.reward : level * MIRROR_PAY[tier];
}
