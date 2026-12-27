/* ============================================================================
 * data.js — Değişmeyen oyun verisi (kostüm, demirci, rün, düşman, tuzak, paket).
 * Hiçbir modülü import etmez; bağımlılık grafiğinin en altındadır.
 * ==========================================================================*/

export const ARENA_W = 2200;
export const ARENA_H = 1400;
export const MAX_STAGE = 200;
export const WAVES_PER_STAGE = 2;

/* Oyunun (state.js, game.js) ve kart metinlerinin ORTAK sayıları: metin ile gerçek etki ayrışmasın. */
export const forgeDmg = lv => (22 + lv * 4.2) * (1 + lv * 0.04);
export const forgeSpd = lv => 250 + lv * 9.5;
export const SPIN_RADIUS = { base: 145, pull: 180 };   // pull: Çekim Kasırgası ustalığıyla
export const FREEZE_ATK_SPEED = 1.3;                   // Zaman Dondurma sürerken saldırı hızı çarpanı
export const SLOW_FACTOR = 0.55;                       // Kırağı Rünü'nün hız çarpanı (ağır rakipler: AI_TUNING.tank.slowFactor)
export const CRIT_CAP = 0.85;                          // toplam kritik şansının üst sınırı
export const CRIT_CARD_STEP = 0.12;                    // Ölümcül Darbe kartının kademe başına kattığı kritik şansı

const pctOver = ratio => Math.round((ratio - 1) * 100);
const dec1 = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

/* fx: kesiğin ana rengi, fx2: ortasındaki ikinci renk. finisherBolt: 3. kombo darbesine inen görsel şimşek. */
export const SKINS = [
  { id:0, name:'Acemi Gezgin', price:0, tier:'Temel', body:'#7c7268', cape:'#5a4e45', trim:'#a59a8e', blade:'#bfc5cc', fx:'#cfd6de', fx2:'#8f97a1', glow:0, desc:'Sade başlangıç kıyafeti; gri, parıltısız kesikler.' },
  { id:1, name:'Demir Muhafız', price:600, tier:'Nadir', body:'#5a6b82', cape:'#2c466b', trim:'#c6d8ee', blade:'#e0f0ff', fx:'#7ecbff', fx2:'#ffffff', glow:1, desc:'Çelik zırh ve gümüş-mavi kesikler.' },
  { id:2, name:'Kızıl Samuray', price:2400, tier:'Destansı', body:'#8f1d24', cape:'#c92a2a', trim:'#f5c451', blade:'#ffdede', fx:'#ff4b5c', fx2:'#ffb3c1', glow:2, desc:'Kızıl kesik yayları ve sakura pembesi izler.' },
  { id:3, name:'Zümrüt Avcı', price:6800, tier:'Destansı', body:'#1d6b47', cape:'#144d33', trim:'#8dffb5', blade:'#b8ffda', fx:'#3cd070', fx2:'#a8ff78', glow:3, desc:'Zümrüt ve açık yeşil rüzgâr kesikleri.' },
  { id:4, name:'Fırtına Şövalyesi', price:18000, tier:'Efsanevi', body:'#243a73', cape:'#1a2a54', trim:'#70e1ff', blade:'#e0faff', fx:'#48d1ff', fx2:'#fff275', glow:4, finisherBolt:true, desc:'Mavi-sarı kesikler; 3. kombo darbesine şimşek iner (görsel efekt).' },
  { id:5, name:'Cehennem Lordu', price:44000, tier:'Efsanevi', body:'#3d1212', cape:'#9e1b1b', trim:'#ff8c24', blade:'#ffd066', fx:'#ff5500', fx2:'#ffdd33', glow:5, desc:'Lav turuncusu ve alev sarısı kesikler.' },
  { id:6, name:'Gölge İmparatoru', price:98000, tier:'Mitik', body:'#211238', cape:'#4c1d95', trim:'#d8b4fe', blade:'#f3e8ff', fx:'#b06cff', fx2:'#ff4fd8', glow:6, desc:'Boyut yırtan mor-pembe yarıklar.' },
  { id:7, name:'Kozmik İlah', price:210000, tier:'İlahi', body:'#15193d', cape:'#312e81', trim:'#ffe28a', blade:'#ffffff', fx:'#60f5ff', fx2:'#ff7ae5', glow:7, desc:'Yörünge yıldızları ve camgöbeği-pembe galaksi kesikleri.' },
  { id:8, name:'Güneş Ejderi', price:360000, tier:'Ebedi', body:'#5c2808', cape:'#d97706', trim:'#fff3b0', blade:'#ffffff', fx:'#ffbe2e', fx2:'#ff5924', glow:8, desc:'Yörünge korları ve altın-turuncu ejder ateşi kesikleri.' },
  { id:9, name:'Hiçlik Hükümdarı', price:550000, tier:'Aşkın', body:'#0d0b18', cape:'#3b0764', trim:'#f0abfc', blade:'#ffffff', fx:'#e879f9', fx2:'#38bdf8', glow:9, desc:'En üst kademe; fuşya-mavi prizmatik süpernova kesikleri.' }
];

export const FORGE_ITEMS = [
  { key:'dmg',  name:'⚔️ Kılıç Keskinliği', desc:'Temel kılıç ve yetenek hasarını artırır.', base:75,  mult:1.40, max:30, val:lv=>`+%${pctOver(forgeDmg(lv)/forgeDmg(0))} Hasar` },
  { key:'hp',   name:'🛡️ Zırh Dayanıklılığı',desc:'Maksimum can puanını kalıcı artırır.',    base:70,  mult:1.38, max:30, val:lv=>`+${lv*24} Can` },
  { key:'spd',  name:'🥾 Çeviklik',          desc:'Hareket ve atılma hızını güçlendirir.',   base:90,  mult:1.44, max:15, val:lv=>`+%${dec1((forgeSpd(lv)/forgeSpd(0)-1)*100)} Hız` },
  { key:'crit', name:'💥 Kritik Ustalığı',   desc:'2x hasar vuran kritik vuruş şansı.',      base:110, mult:1.46, max:20, val:lv=>`%${8+lv*3} Kritik` },
  { key:'regen',name:'💚 Yaşam Özü',         desc:'Savaş sırasında saniyede can yeniler.',   base:105, mult:1.44, max:20, val:lv=>`+${dec1(lv*0.6)}/sn` },
  { key:'gold', name:'🪙 Altın Bereketi',    desc:'Rakip ve bölüm altınlarını katlar.',      base:120, mult:1.46, max:25, val:lv=>`+%${lv*12} Altın` },
  { key:'cdr',  name:'🌀 Odaklanma',         desc:'Atılma, Kasırga ve Ulti beklemesini azaltır.', base:135, mult:1.48, max:15, val:lv=>`-%${lv*3} Bekleme` }
];

export const RUNES = [
  { id:'flame_edge', name:'🔥 Kor Tılsımı', price:1600, desc:'Vuruşlarda ekstra yanma hasarı (%15) verir.' },
  { id:'frost_ring', name:'❄️ Kırağı Rünü', price:3400, desc:`Vurduğun düşmanları ve ayna rakibini 2 sn boyunca %${Math.round((1 - SLOW_FACTOR) * 100)} yavaşlatır.` },
  { id:'crit_arc',   name:'⚡ Yıldırım Mührü', price:7500, desc:'Kritik vuruşlar yakındaki en fazla 3 rakibe zincirleme şimşek sıçratır (%50 → %35 → %25 hasar).' },
  { id:'vamp_gem',   name:'🩸 Kan Yakutu', price:16000, desc:'Rakibe isabet eden her 8. kılıç vuruşunda maksimum canının %6’sını yeniler.' },
  { id:'guard_orb',  name:'🛡️ Kalkan Küresi', price:32000, desc:'Her dalga ve Ayna Düellosu başında kalkanını 30 puana yeniler.' },
  { id:'midas_seal', name:'👑 Midas Mührü', price:65000, desc:'Rakip ve bölüm altınlarını kalıcı +%25 artırır.' }
];

/* Yıldırım Mührü zinciri: her halka bir önceki hedeften en fazla `range` uzağa sıçrar. */
export const CRIT_ARC = { range: 230, falloff: [0.50, 0.35, 0.25] };

/* Kalkan kaynakları (her dalga ve Ayna Düellosu başında yenilenir). */
export const GUARD_ORB_SHIELD = 30;
export const IRON_WILL_SHIELD = 25;

export const MASTERY_MILESTONES = [25, 50, 75, 125, 150, 175];
export const MASTERY_POOL = [
  { id:'sword_wave', name:'🌊 Kılıç Şok Dalgası', desc:'3. kombo darbesi ileriye delici enerji dalgası fırlatır.' },
  { id:'dash_nova',  name:'⚡ Atılma Patlaması',  desc:'Atılma bitişinde etrafındaki düşmanlara alan hasarı verir.' },
  { id:'spin_pull',  name:'🌀 Çekim Kasırgası',   desc:`Kasırga menzili %${pctOver(SPIN_RADIUS.pull/SPIN_RADIUS.base)} büyür; düşmanları ve ayna rakibini içine çeker.` },
  { id:'lifesteal',  name:'🩸 Kan Kılıcı',        desc:'Kritik vuruşlar maksimum canının %4’ünü yeniler.' },
  { id:'double_gold',name:'👑 Altın Ustalığı',    desc:'Rakip ve bölüm altınları kalıcı +%25 artar.' },
  { id:'iron_will',  name:'🛡️ Demir İrade',       desc:'Her dalga ve Ayna Düellosu başında +25 koruyucu kalkan kazanırsın.' }
];

export const ULT_STAGE = 100; // Ulti seçimini açan bölüm
export const ULTS = [
  { id:'meteor', name:'☄️ Kıyamet Meteoru', cd:24, desc:'Tüm arenadaki düşmanların tepesine dev meteorlar yağdırır.' },
  { id:'freeze', name:'⏳ Zaman Dondurma',  cd:26, desc:`5 sn boyunca düşmanları, mermileri ve tuzakları dondurur; donmuş düşman ve tuzaklar zarar vermez, %${pctOver(FREEZE_ATK_SPEED)} daha hızlı saldırırsın.` },
  { id:'shadow', name:'👥 Gölge Ordusu',    cd:25, desc:'8 sn boyunca seninle savaşan 3 gölge şövalye çağırır.' }
];

/* Bölüm sonu koşu kartları. Her seçim bir kademedir; `max` kademeye ulaşan kart o koşuda bir daha
 * çıkmaz. Üst sınırlar: hasar 2,99x • hız 1,57x • +150 can ve +125 kalkan • menzil 1,94x • +%36 kritik.
 * Kritik kartı CRIT_CAP'e varınca daha erken dolar; metni bu yüzden game.js'te kalan paya göre yazılır. */
export const RUN_CARDS = [
  { id:'dmg',  max:6, title:'⚔️ Keskin Ağız',  desc:'Bu koşuda hasarın +%20 artar.',            apply: b => { b.dmg *= 1.2; } },
  { id:'spd',  max:4, title:'💨 Rüzgâr Adımı', desc:'Bu koşuda hareket hızın +%12 artar.',      apply: b => { b.spd *= 1.12; } },
  { id:'hp',   max:5, title:'❤️ Yaşam Pınarı', desc:'Bu koşuda Max Can +30 ve +25 Kalkan.',     apply: b => { b.bonusHp += 30; b.bonusShield += 25; } },
  { id:'wide', max:4, title:'🌙 Geniş Yay',    desc:'Bu koşuda kılıç menzilin +%18 büyür.',     apply: b => { b.wide *= 1.18; } },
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
export const QUEST_DEFS = [
  { id:'kills',  name:'⚔️ Arena Avcısı',    desc:'Bugün 20 rakip yen.',       target:20, reward:250 },
  { id:'stages', name:'🏛️ Bölüm Fatihi',    desc:'Bugün 2 bölüm tamamla.',    target:2,  reward:400 },
  { id:'combo',  name:'🔥 Kombo Ustası',    desc:'Tek seferde 15x kombo yap.',target:15, reward:350 }
];

/* Rakipler. Arayüzdeki tüm sayılar bu dizinin uzunluğundan okunur. */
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
  { id:23, stage:200, name:'Ebedi Kolezyum İlahı',hp:2200,dmg:54,spd:124, r:36, col:'#ffd43b', ai:'boss'   }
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
    slamReach: 150,    // yarıçap = boss.r + slamReach
    slamRange: 430,    // oyuncu bu mesafedeyse saldırır
    slamDmg: 1.35
  }
};

/* Atılganın tek hamlede aldığı yol (uyarı çizgisi ve hamle kararı aynı değeri kullanır). */
export function lungeLength(en) {
  return en.spd * AI_TUNING.dasher.lungeSpeed * AI_TUNING.dasher.lunge;
}

export const AI_LABELS = {
  melee:  '⚔️ Yakın dövüş: doğrudan üstüne yürür.',
  ranged: '🏹 Menzilli: mesafesini korur, tek mermi atar.',
  mage:   '🔮 Büyücü: mesafesini korur, üçlü yelpaze atar.',
  tank:   '🛡️ Ağır: %30 az hasar alır, yavaşlatmaya dirençli, çarpınca iter.',
  dasher: '💨 Atılgan: nişan alıp kısa hamle yapar, sonra sersemler.',
  boss:   '👑 Boss: mermi halkası + periyodik yer sarsıntısı (alan saldırısı).'
};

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
export function mirrorReward(level, tier) {
  return level === TRUE_MIRROR.level ? TRUE_MIRROR.reward : level * 25 * (tier + 1);
}
