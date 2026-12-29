/* ============================================================================
 * admin.js — Admin paneli: geçici Sandbox ve kalıcı Hesap Düzenleyici.
 * Giriş düğmeleri Ayarlar ve Hesap ekranının altındadır; lobi ve HUD admin hesabında da normal
 * oyuncununkiyle aynıdır. Düğmeler de panel de yalnızca cloud.js'teki isAdmin() doğruyken kurulur,
 * yetki düşünce DOM'dan kalkar. Yetkiyi veren tek yer sunucudaki profiles.role'dür.
 * ui.js'i import etmez, gerekenleri initAdmin() ile alır.
 * ==========================================================================*/
import {
  MAX_STAGE, SKINS, FORGE_ITEMS, RUNES, MASTERY_POOL, ULTS, RUN_CARDS, TRAPS, ENEMIES_BY_STAGE,
  MIRROR_LEVELS, MIRROR_TIERS, MIRROR_AI, TRUE_MIRROR, DAILY_REWARDS, QUEST_DEFS, ARENAS, AD_LIMITS, BOSS_FIRST_CLEAR, dailyScale, mirrorKey, resolveCut
} from './data.js';
import { MAX_COSTUME_LEVEL, levelsOf, upgradeCost } from './costumes.js';
import { INTROS, introsFor } from './intros.js';
import { rich } from './icons.js';
import {
  GOLD_CAP, save, skin, ult, game, adoptSave, isSandbox, cheat, toggleCheat, enterSandbox, exitSandbox, resetLosses, todayStr, dailyClaimed
} from './state.js';
import {
  startStage, startMirror, leaveBattle, goToLobby, refreshPlayerStats, addRunCard, clearRunCards, springTrap
} from './game.js';
import { dnaStyle } from './mirror.js';
import { isAdmin, syncNow, requestCloudSave } from './cloud.js';

const DNA_LIMIT = 999999999;
const STREAK_LIMIT = 9999;
const PAUSE_KEY = 'kilic_ustasi_admin_pause_v1'; // bu cihazın görünüm tercihi: oyun kaydına girmez, yetki vermez
const TRUE_KEY = mirrorKey(TRUE_MIRROR.level, TRUE_MIRROR.tier);
const ALL_MIRRORS = [
  ...MIRROR_LEVELS.map(level => ({ level, tiers: MIRROR_TIERS.map((name, tier) => ({ name, tier })) })),
  { level: TRUE_MIRROR.level, tiers: [{ name: 'Gerçek Ayna', tier: TRUE_MIRROR.tier }] }
];
const BOSSES = ENEMIES_BY_STAGE.filter(e => e.ai === 'boss');
const CHEATS = [['god', '🛡️ Ölümsüzlük'], ['oneHit', '💀 Tek Vuruş'], ['noCd', '⚡ Bekleme Yok']];
const DNA_FIELDS = [['attacks', '⚔️ Saldırı'], ['dashes', '💨 Atılma'], ['spins', '🌀 Kasırga']];

const fmt = n => n.toLocaleString('tr-TR');
const clampInt = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };

let app = null;       // { showScreen, openScreen, activeScreenId, showToast, refreshLobby, afterSaveReplaced, guardTaps }
let nodes = null;     // { screen, body, tabs, bar }: panel kuruluyken dolu
let tab = 'sandbox';  // 'sandbox' | 'editor'
let returnTo = null;  // panelin açıldığı ekranın kimliği veya null (lobi)
let saving = false;
const SAME = 'same'; // ayna seçicilerinde "oyuncununki"
const pick = { stage: 1, wave: 1, mirror: MIRROR_LEVELS[0], tier: 0, mirrorSkin: SAME, mirrorUlt: SAME, gold: 10000 };
/* Seçilen ayna kostümü ve ultisi; ikisi de oyuncununkiyse boş kalır. */
const mirrorLook = () => ({
  ...(pick.mirrorSkin !== SAME && { skinId: Number(pick.mirrorSkin) }), ...(pick.mirrorUlt !== SAME && { ultId: pick.mirrorUlt || null })
});

/* ==================== DOM YARDIMCILARI ==================== */
function el(tag, { textContent, ...props } = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  if (textContent !== undefined) rich(node, textContent);
  node.append(...children.filter(c => c !== null));
  return node;
}
const button = (text, onclick, className = 'adm-chip', disabled = false) => el('button', { type: 'button', textContent: text, className, onclick, disabled });
const toggle = (text, on, onclick, disabled = false) => {
  const b = button(text, onclick, 'adm-chip' + (on ? ' on' : ''), disabled);
  b.setAttribute('aria-pressed', on);
  return b;
};
const row = (...children) => el('div', { className: 'adm-row' }, ...children);
const card = (title, ...children) => el('div', { className: 'card' }, el('h3', { textContent: title }), ...children);
const text = (t, className = '') => el('p', { textContent: t, className });
function numberInput(value, min, max, label) {
  const input = el('input', { type: 'number', className: 'acc-input adm-num', value, min, max, inputMode: 'numeric' });
  input.setAttribute('aria-label', label);
  return input;
}
function select(options, value, onchange, label) {
  const s = el('select', { className: 'acc-input adm-select' }, ...options.map(([v, t]) => el('option', { value: v, textContent: t })));
  s.value = value;
  s.onchange = () => onchange(s.value);
  s.setAttribute('aria-label', label);
  return s;
}

/* ==================== ORTAK KAYIT ALANLARI ==================== */
const clone = v => JSON.parse(JSON.stringify(v));
/* Karşılaştırma metni: listede sıra, nesnede anahtar sırası fark sayılmaz (kaldırıp geri eklenen rün değişiklik değildir). */
const canon = v => JSON.stringify(Array.isArray(v) ? [...v].sort() : v && typeof v === 'object' ? Object.entries(v).sort() : v);

function toggleItem(list, id) {
  const i = list.indexOf(id);
  if (i < 0) list.push(id); else list.splice(i, 1);
}
function takeSnapshot(t, level) { t.snapshots[level] = { dmgLv: t.forge.dmg, hpLv: t.forge.hp, skinId: t.skinId }; }
function setClear(t, key, on) {
  if (on) t.mirrorCleared[key] = true; else delete t.mirrorCleared[key];
  if (key === TRUE_KEY) t.pvpUnlocked = on; // PvP kilidinin tek kaynağı bu zaferdir
}

let mirrorsOpen = false;

/* Sandbox'ta canlı `save`, düzenleyicide taslak üzerinde çalışır. changed(): paneli yeniden çizer;
 * typed(): yazılmakta olan kutuyu bozmadan yalnızca özetleri tazeler. `ref` verilirse (düzenleyici)
 * her kart, kendi alanlarını o kopyaya döndüren bir "Geri Al" düğmesi alır. */
function saveCards(t, changed, typed, ref = null) {
  const live = []; // kutuya yazıldıkça tazelenecek başlık ve düğmeler
  const onType = () => { for (const refresh of live) refresh(); typed(); };

  function section(title, keys, body, undo = () => { for (const k of keys) t[k] = clone(ref[k]); }) {
    const node = card(title(), ...body);
    live.push(() => { rich(node.firstChild, title()); });
    if (ref) {
      const back = button('↩ Geri Al', () => { undo(); changed(); }, 'adm-chip adm-undo');
      const refresh = () => { back.disabled = keys.every(k => canon(t[k]) === canon(ref[k])); };
      live.push(refresh); refresh();
      node.append(row(back));
    }
    return node;
  }
  /* Yazıldıkça işlenen sayı kutusu ve adım düğmeleri. Boş veya geçersiz metin son geçerli değeri bozmaz. */
  function stepper(label, get, set, min, max, steps, presets) {
    const input = numberInput(get(), min, max, label);
    input.oninput = () => { const n = input.value === '' ? null : clampInt(input.value, min, max); if (n !== null) { set(n); onType(); } };
    const to = n => () => { set(clampInt(n, min, max)); changed(); };
    return [input, row(
      ...steps.map(d => button(d > 0 ? `+${d}` : `−${-d}`, () => to(get() + d)())),
      ...presets.map(([name, n]) => button(name, to(n))))];
  }
  function listSection(title, items, key, set, after = changed, { locked = () => false, clear = 'Tümünü Kaldır', extra = [], keys = [key] } = {}) {
    return section(() => `${title} (${t[key].length}/${items.length})`, keys, [
      row(...items.map(it => toggle(it.name, t[key].includes(it.id), () => { toggleItem(t[key], it.id); after(); }, locked(it)))),
      row(button('Tümünü Aç', () => { set(items.map(it => it.id)); after(); }), button(clear, () => { set([]); after(); })),
      ...extra
    ]);
  }

  const gold = numberInput(pick.gold, 0, GOLD_CAP, 'Altın miktarı');
  gold.oninput = () => { pick.gold = clampInt(gold.value, 0, GOLD_CAP) ?? 0; };
  const setGold = fn => () => { t.gold = clampInt(fn(pick.gold), 0, GOLD_CAP); changed(); };

  const setForge = (key, lv, max) => { t.forge[key] = Math.max(0, Math.min(max, lv)); changed(); };
  const allForge = fn => () => { for (const it of FORGE_ITEMS) t.forge[it.key] = fn(it); changed(); };

  const eachClear = on => () => { for (const m of ALL_MIRRORS) for (const x of m.tiers) setClear(t, mirrorKey(m.level, x.tier), on); changed(); };
  const today = todayStr();
  const nextDay = () => t.dailyStreak % DAILY_REWARDS.length;

  const cards = [
    section(() => `🪙 Altın: ${fmt(t.gold)}`, ['gold'], [gold,
      row(button('➕ Ekle', setGold(n => t.gold + n)), button('➖ Çıkar', setGold(n => t.gold - n)),
        button('= Belirle', setGold(n => n)), button('0 Yap', setGold(() => 0)))]),

    section(() => `🏛️ En Yüksek Bölüm: ${t.maxStage}`, ['maxStage'],
      stepper('En yüksek bölüm', () => t.maxStage, n => { t.maxStage = n; }, 1, MAX_STAGE, [-10, -1, 1, 10],
        [1, 50, 100, MAX_STAGE].map(n => [String(n), n]))),

    section(() => '⚒️ Demirci', ['forge'], [...FORGE_ITEMS.map(it => {
      const lv = t.forge[it.key];
      return el('div', { className: 'adm-forge' }, el('span', { textContent: `${it.name} ${lv}/${it.max}` }), row(
        button('−1', () => setForge(it.key, lv - 1, it.max), 'adm-chip', lv <= 0), button('+1', () => setForge(it.key, lv + 1, it.max), 'adm-chip', lv >= it.max),
        button('0', () => setForge(it.key, 0, it.max)), button('Max', () => setForge(it.key, it.max, it.max))));
    }), row(button('Tümü Max', allForge(it => it.max)), button('Tümünü Sıfırla', allForge(() => 0)))]),

    listSection('✨ Kostümler', SKINS, 'ownedSkins', ids => { t.ownedSkins = [...new Set([0, ...ids])]; }, () => {
      if (!t.ownedSkins.includes(t.skinId)) t.skinId = 0; // kuşanılan kaldırıldı: temel kostüme dön
      changed();
    }, {
      locked: sk => sk.id === 0, clear: 'Temele Dön', keys: ['ownedSkins', 'skinId'],
      extra: [el('label', { className: 'adm-label' }, 'Kuşanılan', select(
        SKINS.filter(sk => t.ownedSkins.includes(sk.id)).map(sk => [sk.id, sk.name]), t.skinId,
        v => { t.skinId = Number(v); changed(); }, 'Kuşanılan kostüm'))]
    }),
    section(() => `⬆ Kostüm Seviyeleri (${SKINS.filter(sk => t.costumeLevels[sk.id] >= MAX_COSTUME_LEVEL).length}/${SKINS.length} usta)`, ['costumeLevels'], [
      text('Seviye, kostüm kaldırılsa da saklanır; yeniden açılınca kaldığı yerden sürer.'),
      el('div', { className: 'adm-levels' }, ...SKINS.map(sk => {
        const lv = t.costumeLevels[sk.id], cost = upgradeCost(sk.id, lv);
        const to = (label, n, off = false) => button(label, () => { t.costumeLevels[sk.id] = n; changed(); }, 'adm-chip', off);
        const name = el('span', { textContent: `${sk.name} Sv. ${lv}/${MAX_COSTUME_LEVEL}`, title: cost === null ? 'Usta seviyesi' : `Oyuncu bedeli: ${fmt(cost)} altın` });
        return el('div', { className: 'adm-forge' }, name, row(
          to('−1', lv - 1, lv <= 1), to('+1', lv + 1, lv >= MAX_COSTUME_LEVEL), to('Sv. 1', 1), to(`Sv. ${MAX_COSTUME_LEVEL}`, MAX_COSTUME_LEVEL)));
      })),
      row(button('Tüm Kostümleri Sv. 5 Yap', () => { for (const sk of SKINS) t.costumeLevels[sk.id] = MAX_COSTUME_LEVEL; changed(); }),
        button('Kostüm Seviyelerini Sıfırla (Sv. 1)', () => { t.costumeLevels = levelsOf(null); changed(); }))
    ]),
    section(() => `📣 Tanıtım Kartları (${t.seenIntros.length}/${INTROS.length} görüldü)`, ['seenIntros'], [
      text('Görülmemiş tanıtım, rakibin veya tuzağın ilk çıktığı bölüme girince açılır.'),
      row(button('Görülen Tanıtımları Sıfırla', () => { t.seenIntros = []; changed(); }, 'adm-chip', !t.seenIntros.length),
        button('Tümünü Görülmüş Say', () => { t.seenIntros = INTROS.map(x => x.id); changed(); }, 'adm-chip', t.seenIntros.length === INTROS.length))
    ]),
    listSection('💍 Rünler', RUNES, 'runes', ids => { t.runes = ids; }),
    listSection('🌟 Ustalıklar', MASTERY_POOL, 'masteries', ids => { t.masteries = ids; }),

    section(() => '⚡ Ulti', ['ultId'], [row(toggle('Yok', !t.ultId, () => { t.ultId = null; changed(); }),
      ...ULTS.map(u => toggle(u.name, t.ultId === u.id, () => { t.ultId = u.id; changed(); })))]),

    section(() => '⚔️ Online PvP Kilidi', ['pvpUnlocked'], [
      text('Kilidi yalnızca Gerçek Ayna zaferi açar: burada açıp kapatmak o zaferi de ekler veya kaldırır.'),
      row(toggle(t.pvpUnlocked ? '🔓 Açık' : '🔒 Kapalı', t.pvpUnlocked, () => { setClear(t, TRUE_KEY, !t.pvpUnlocked); changed(); }))
    ], () => setClear(t, TRUE_KEY, ref.pvpUnlocked)),

    section(() => `🎁 Günlük Ödül: ${t.dailyStreak} alındı • sırada Gün ${nextDay() + 1} (+${fmt(DAILY_REWARDS[nextDay()] * dailyScale(t.maxStage))} 🪙)`,
      ['dailyStreak', 'lastDailyDate', 'quests', 'questsClaimed', 'adUse'], [
        ...stepper('Toplam alınan günlük ödül', () => t.dailyStreak, n => { t.dailyStreak = n; }, 0, STREAK_LIMIT, [-1, 1], [['0', 0]]),
        row(toggle('Bugünkü ödül alındı', dailyClaimed(t), () => { t.lastDailyDate = dailyClaimed(t) ? '' : today; changed(); })),
        ...QUEST_DEFS.map(q => {
          const full = (t.quests[q.id] || 0) >= q.target;
          return el('div', { className: 'adm-quest' }, el('span', { textContent: `${q.name} ${Math.min(q.target, t.quests[q.id] || 0)}/${q.target}` }),
            toggle('Tamam', full, () => { t.quests[q.id] = full ? 0 : q.target; changed(); }),
            toggle('Ödül alındı', !!t.questsClaimed[q.id], () => {
              if (t.questsClaimed[q.id]) delete t.questsClaimed[q.id]; else t.questsClaimed[q.id] = true;
              changed();
            }));
        }),
        row(el('span', { textContent: `📺 Bugün kullanılan önizleme: bonus ${t.adUse.double}/${AD_LIMITS.double}, canlanma ${t.adUse.revive}/${AD_LIMITS.revive}` }),
          button('Hakları Yenile', () => { t.adUse = { ...t.adUse, double: 0, revive: 0 }; changed(); }, 'adm-chip', !t.adUse.double && !t.adUse.revive))
      ]),

    section(() => `👑 İlk Kesim Ödülleri (${Object.keys(BOSS_FIRST_CLEAR).filter(s => t.bossFirstCleared[s]).length}/${Object.keys(BOSS_FIRST_CLEAR).length} alındı)`, ['bossFirstCleared'], [
      text('Alındı işareti kalkan boss bir sonraki yenilişinde ödülünü yeniden verir.'),
      row(...Object.entries(BOSS_FIRST_CLEAR).map(([stage, prize]) => {
        const chip = toggle(stage, !!t.bossFirstCleared[stage], () => { if (t.bossFirstCleared[stage]) delete t.bossFirstCleared[stage]; else t.bossFirstCleared[stage] = true; changed(); });
        chip.title = `${fmt(prize)} altın`;
        return chip;
      })),
      row(button('Tümü Alındı', () => { t.bossFirstCleared = Object.fromEntries(Object.keys(BOSS_FIRST_CLEAR).map(s => [s, true])); changed(); }),
        button('Tümünü Sıfırla', () => { t.bossFirstCleared = {}; changed(); }))
    ]),

    section(() => `🔬 Savaş DNA: ${fmt(t.dna.attacks + t.dna.dashes + t.dna.spins)}`, ['dna'], [
      ...DNA_FIELDS.map(([key, name]) => {
        const input = numberInput(t.dna[key], 0, DNA_LIMIT, `${name} sayısı`);
        input.oninput = () => { const n = input.value === '' ? null : clampInt(input.value, 0, DNA_LIMIT); if (n !== null) { t.dna[key] = n; onType(); } };
        return el('div', { className: 'adm-dna' }, el('span', { textContent: name }), input, button('0', () => { t.dna[key] = 0; changed(); }));
      }),
      row(button('DNA\'yı Sıfırla', () => { for (const [key] of DNA_FIELDS) t.dna[key] = 0; changed(); }))
    ])
  ];

  const mirrorTitle = () => `🪞 Ayna Kayıtları (${Object.keys(t.mirrorCleared).filter(k => t.mirrorCleared[k]).length} zafer, ${Object.keys(t.snapshots).length} anlık görüntü)`;
  const mirrors = section(mirrorTitle, ['snapshots', 'mirrorCleared'], [
    text('📸: o bölümün kayıtlı kılıç/zırh gücü (açınca şu anki demirci seviyesi yazılır). Harfler: geçilen zorluk kademeleri.'),
    row(button('Tüm Zaferleri Aç', eachClear(true)), button('Tüm Zaferleri Kaldır', eachClear(false)),
      button('📸 Tümünü Oluştur', () => { for (const lv of MIRROR_LEVELS) takeSnapshot(t, lv); changed(); }),
      button('📸 Tümünü Sil', () => { t.snapshots = {}; changed(); })),
    el('details', { open: mirrorsOpen, ontoggle: e => { mirrorsOpen = e.target.open; } }, el('summary', { textContent: 'Bölüm bölüm düzenle' }),
      ...ALL_MIRRORS.map(m => el('div', { className: 'adm-mirror' },
        el('b', { textContent: m.level }),
        m.level === TRUE_MIRROR.level ? null : toggle('📸', !!t.snapshots[m.level], () => {
          if (t.snapshots[m.level]) delete t.snapshots[m.level]; else takeSnapshot(t, m.level);
          changed();
        }),
        ...m.tiers.map(x => {
          const key = mirrorKey(m.level, x.tier), on = !!t.mirrorCleared[key];
          const b = toggle(m.tiers.length > 1 ? x.name[0] : x.name, on, () => { setClear(t, key, !on); changed(); });
          b.title = `${m.level}. bölüm aynası — ${x.name}`;
          return b;
        }))))
  ], () => {
    t.snapshots = clone(ref.snapshots); t.mirrorCleared = clone(ref.mirrorCleared); t.pvpUnlocked = ref.pvpUnlocked;
  });
  mirrors.classList.add('adm-full');
  return [...cards, mirrors];
}

/* ==================== SANDBOX ==================== */
function startSandbox() {
  if (!isAdmin()) return;
  if (!enterSandbox()) { app.showToast('Kayıt hâlâ yükleniyor, birkaç saniye sonra tekrar dene.'); return; }
  pick.stage = save.maxStage;
  document.body.classList.add('sandbox-on');
  nodes.bar.hidden = false;
  app.showToast('⚗️ Sandbox açık: gerçek kaydın kilitlendi.');
  renderAdmin();
}
/* Deneme savaşı biter, gerçek kayıt bellekteki yedekten olduğu gibi döner. Panelden çıkıldıysa panel açık kalır. */
function stopSandbox() {
  if (!isSandbox()) return;
  clearRunCards();
  leaveBattle();
  exitSandbox();
  document.body.classList.remove('sandbox-on');
  if (nodes) nodes.bar.hidden = true;
  returnTo = null;
  app.afterSaveReplaced();
  if (nodes && app.activeScreenId() === 'scrAdmin') { renderAdmin(); nodes.screen.scrollTop = 0; }
  else { goToLobby(); removePanel(); }
  app.showToast('✅ Gerçek kaydına döndün.');
  requestCloudSave();
}

function sandboxCards() {
  if (!isSandbox()) {
    return [el('div', { className: 'card adm-full' }, el('h3', { textContent: '⚗️ Geçici Test Modu' }),
      text('Gerçek kaydının yedeği bellekte tutulur; sandbox açıkken cihaza ve buluta hiçbir şey yazılmaz. Çıkınca veya sayfa yenilenince gerçek kaydın aynen döner.'),
      button('⚗️ SANDBOX\'I BAŞLAT', startSandbox, 'btn-play')),
    /* Aynı pencerede açılır: yüklü uygulamada yeni pencere oturumsuz tarayıcıya düşerdi. Çevrimdışıyken sw.js v2 adresinde bu sayfayı açardı. */
    el('div', { className: 'card adm-full' }, button('v2 Test Sürümüne Gir', () => {
      if (navigator.onLine === false) app.showToast('📡 v2 için internet gerekir.'); else window.location.assign('./v2/');
    }, 'btn-play'))];
  }
  const changed = () => { if (game.mode !== 'lobby') refreshPlayerStats(); app.refreshLobby(); renderAdmin(); };
  const paused = game.mode === 'paused';

  const stage = numberInput(pick.stage, 1, MAX_STAGE, 'Başlatılacak bölüm');
  const wave = select([[1, '1. Dalga'], [2, '2. Dalga / Boss']], pick.wave, v => { pick.wave = Number(v); }, 'Dalga');
  const bossInfo = text('');
  const showBoss = () => {
    const boss = BOSSES.find(b => b.stage === pick.stage);
    const fresh = introsFor(pick.stage, save.seenIntros);
    bossInfo.textContent = (boss ? `👑 2. dalgada ${boss.mid ? 'ara boss' : 'boss'}: ${boss.name}` : 'Bu bölümde boss yok; 2. dalga normal rakiplerle başlar.')
      + (fresh.length ? ` 📣 Tanıtım açılacak: ${fresh.map(x => x.name).join(', ')}.` : '');
  };
  const bossRow = list => row(...list.map(b => {
    const chip = button(`👑 ${b.stage}`, () => { pick.stage = b.stage; pick.wave = 2; renderAdmin(); });
    chip.title = b.name;
    return chip;
  }));
  const replayIntro = button('📣 Bu Bölümün Tanıtımını Sıfırla', () => {
    const ids = INTROS.filter(x => x.stage === pick.stage).map(x => x.id);
    save.seenIntros = save.seenIntros.filter(id => !ids.includes(id));
    app.showToast(ids.length ? `📣 Bölüm ${pick.stage} tanıtımı yeniden açılacak.` : 'Bu bölümde ilk kez çıkan bir şey yok.');
    renderAdmin();
  });
  /* Yazıldıkça okunur; kutudan çıkınca yeniden çizilseydi basılan düğme parmağın altından değişirdi. */
  stage.oninput = () => { if (stage.value !== '') { pick.stage = clampInt(stage.value, 1, MAX_STAGE) ?? pick.stage; showBoss(); } };
  showBoss();
  const tiers = ALL_MIRRORS.find(m => m.level === pick.mirror).tiers;
  if (!tiers.some(x => x.tier === pick.tier)) pick.tier = tiers[0].tier;
  const duel = () => startMirror(pick.mirror, pick.tier, mirrorLook());
  const style = dnaStyle(save.dna), n2 = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 });

  return [
    el('div', { className: 'card adm-full' }, el('h3', { textContent: '⚗️ Sandbox Açık' }),
      text('Buradaki hiçbir değişiklik kaydedilmez.' + (paused ? ' Duraklatılan savaş artık deneme savaşıdır.' : '')),
      row(button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'btn-buy'))),
    card('⚔️ Bölüm Başlat', row(stage, wave),
      bossInfo,
      text('Ana bosslar:'), bossRow(BOSSES.filter(b => !b.mid)),
      text('Ara bosslar:'), bossRow(BOSSES.filter(b => b.mid)),
      row(replayIntro),
      button('▶ Bölümü Başlat', () => startStage(pick.stage, false, pick.wave), 'btn-play')), // eklenen koşu kartları korunur
    card('🏟️ Arena Temaları', text('Dokununca o temada bir bölüm (veya seçili düello) hemen başlar.'),
      row(...ARENAS.map((a, i) => { const s = i ? a.from + 4 : 1; return button(`${s} • ${a.name}`, () => startStage(s, false, 1)); }), button('🪞 Ayna Arenası', duel))),
    card('🪞 Ayna Düellosu Başlat', row(
      select(ALL_MIRRORS.map(m => [m.level, m.level === TRUE_MIRROR.level ? '200 — Gerçek Ayna' : `${m.level}. bölüm`]), pick.mirror,
        v => { pick.mirror = Number(v); renderAdmin(); }, 'Ayna bölümü'),
      select(tiers.map(x => [x.tier, x.name]), pick.tier, v => { pick.tier = Number(v); }, 'Zorluk kademesi')),
    el('label', { className: 'adm-label' }, 'Ayna Kostümü', select([[SAME, `Kuşandığım (${skin().name})`], ...SKINS.map(sk => [sk.id, `${sk.name} Sv. ${save.costumeLevels[sk.id]}`])],
      pick.mirrorSkin, v => { pick.mirrorSkin = v; }, 'Ayna kostümü')),
    el('label', { className: 'adm-label' }, 'Ayna Ultisi', select([[SAME, `Benimki (${ult()?.name ?? 'Yok'})`], ['', 'Yok'], ...ULTS.map(u => [u.id, u.name])],
      pick.mirrorUlt, v => { pick.mirrorUlt = v; }, 'Ayna ultisi')),
    text(`Ayna ultiyi ${MIRROR_TIERS[MIRROR_AI.ultCd.findIndex(v => v !== null)]} kademesinden itibaren, canı azalınca kullanır. Kostüm seviyesi aşağıdaki “Kostüm Seviyeleri”nden gelir.`),
    text(`🔬 DNA yorumu: atılma ${n2(style.evade)} • kasırga ${n2(style.spin)} • saldırganlık ${n2(style.aggr)} (1: ortalama). Sayıları aşağıdaki Savaş DNA kartından değiştir.`),
    button('▶ Düelloyu Başlat', duel, 'btn-play')),
    card('🛡️ Hileler', row(...CHEATS.map(([key, label]) => toggle(label, cheat(key), () => { toggleCheat(key); renderAdmin(); })))),
    card('🔥 Kararlılık',
      text(`Bu oturumdaki yenilgi serisi: ${game.losses.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} • gerçek savaşta alınan hasar −%${Math.round(resolveCut(game.losses, game.stage) * 100)} (bölüm ${game.stage}).`),
      text('Yalnızca bellekte tutulur. Sandbox\'ta ve Ayna Düellosu\'nda ne sayılır ne uygulanır.'),
      row(button('Kararlılık Sıfırla', () => { resetLosses(); app.showToast('🔥 Kararlılık sıfırlandı.'); renderAdmin(); }, 'adm-chip', game.losses === 0))),
    card('🃏 Koşu Kartları', text('Sıradaki bölümlerde de geçerli kalır. Ayna Düellosu kartsız başlar; düelloda duraklatıp ekleyebilirsin.'),
      row(...RUN_CARDS.map(c => button(`${c.title} ${game.runBuffs.picks[c.id] || 0}/${c.max}`, () => {
        if (!addRunCard(c.id)) app.showToast('Bu kart üst sınırına ulaştı.');
        renderAdmin();
      }))), row(button('Kartları Sıfırla', () => { clearRunCards(); renderAdmin(); }))),
    card('⚠️ Tuzak Tetikle', text(paused ? 'Tuzak, devam ettiğinde uyarısıyla birlikte başlar.' : 'Önce bir savaş başlat, sonra ⏸ duraklatıp buraya dön.'),
      row(...TRAPS.map(t => button(t.tag, () => {
        if (springTrap(t.id)) app.showToast(`⚠️ ${t.name} eklendi (${game.hazards.length} etkin).`);
      }, 'adm-chip', !paused)))),
    ...saveCards(save, changed, app.refreshLobby)
  ];
}

/* ==================== KALICI HESAP DÜZENLEYİCİ ==================== */
/* Düzenlenen alanlar. Ses/grafik gibi ayarlar taslağa girmez, kaydederken güncel hâlleri korunur. */
const EDIT_KEYS = [
  'gold', 'maxStage', 'skinId', 'ownedSkins', 'costumeLevels', 'seenIntros', 'forge', 'runes', 'masteries', 'ultId', 'snapshots', 'mirrorCleared', 'pvpUnlocked',
  'bossFirstCleared', 'dna', 'dailyStreak', 'lastDailyDate', 'questDate', 'quests', 'questsClaimed', 'adUse' // questDate: dünkü görevler bugüne sayılmasın
];
const editable = s => clone(Object.fromEntries(EDIT_KEYS.map(k => [k, s[k]])));
const sameSave = (a, b) => EDIT_KEYS.every(k => canon(a[k]) === canon(b[k]));
let base = null, draft = null; // base: taslağın dayandığı gerçek kayıt
/* { at, data, used }: ilk kalıcı kayıttan önceki hâl. Yalnızca bellekte durur; used: bu yedekten sonra kayıt yapıldı. */
let backup = null;
function loadDraft() { base = editable(save); draft = editable(save); }
function takeBackup() { backup = { at: Date.now(), data: editable(save), used: false }; }
function forgetEdits() { base = draft = backup = null; }

/* Kayıt bu sırada başka yerden değiştiyse (başka sekme, bulut, gün dönümü) dokunulmamış alanlar yenisini alır. */
function rebaseDraft() {
  if (!draft) { loadDraft(); return false; }
  if (sameSave(save, base)) return false;
  for (const k of EDIT_KEYS) if (canon(draft[k]) === canon(base[k])) draft[k] = clone(save[k]);
  base = editable(save);
  return true;
}

function describeChanges(from, to) {
  const out = [];
  const value = (label, a, b) => { if (a !== b) out.push(`${label}: ${a} → ${b}`); };
  const list = (label, a, b, name) => {
    const diff = [...b.filter(x => !a.includes(x)).map(x => `+${name(x)}`), ...a.filter(x => !b.includes(x)).map(x => `−${name(x)}`)];
    if (diff.length) out.push(`${label}: ${diff.join(', ')}`);
  };
  const nameIn = items => id => items.find(it => it.id === id)?.name ?? id, skinName = nameIn(SKINS); // tanınmayan kimlik olduğu gibi görünür
  value('🪙 Altın', fmt(from.gold), fmt(to.gold));
  value('🏛️ En yüksek bölüm', from.maxStage, to.maxStage);
  for (const it of FORGE_ITEMS) value(it.name, from.forge[it.key], to.forge[it.key]);
  list('✨ Kostüm', from.ownedSkins, to.ownedSkins, skinName);
  value('✨ Kuşanılan', skinName(from.skinId), skinName(to.skinId));
  for (const sk of SKINS) value(`⬆ ${sk.name}`, `Sv. ${from.costumeLevels[sk.id]}`, `Sv. ${to.costumeLevels[sk.id]}`);
  if (canon(from.seenIntros) !== canon(to.seenIntros)) out.push(`📣 Görülen tanıtım: ${from.seenIntros.length} → ${to.seenIntros.length}`);
  list('💍 Rün', from.runes, to.runes, nameIn(RUNES));
  list('🌟 Ustalık', from.masteries, to.masteries, nameIn(MASTERY_POOL));
  value('⚡ Ulti', nameIn(ULTS)(from.ultId) ?? 'Yok', nameIn(ULTS)(to.ultId) ?? 'Yok');
  const cleared = s => Object.keys(s.mirrorCleared).filter(k => s.mirrorCleared[k]);
  list('🪞 Ayna zaferi', cleared(from), cleared(to), k => k.replace('_', '. bölüm/'));
  list('👑 İlk kesim', Object.keys(from.bossFirstCleared), Object.keys(to.bossFirstCleared), s => `${s}. bölüm`);
  const shots = s => Object.entries(s.snapshots).map(([lv, x]) => `${lv}: ⚔️${x.dmgLv} 🛡️${x.hpLv} ${skinName(x.skinId)}`);
  list('📸 Ayna görüntüsü', shots(from), shots(to), x => x);
  value('⚔️ Online PvP', from.pvpUnlocked ? 'Açık' : 'Kapalı', to.pvpUnlocked ? 'Açık' : 'Kapalı');
  const daily = s => (dailyClaimed(s) ? 'alındı' : 'alınmadı');
  value('🎁 Alınan günlük ödül', from.dailyStreak, to.dailyStreak);
  value('🎁 Bugünkü ödül', daily(from), daily(to));
  for (const q of QUEST_DEFS) {
    const claimed = s => (s.questsClaimed[q.id] ? 'ödül alındı' : 'ödül alınmadı');
    value(q.name, from.quests[q.id], to.quests[q.id]);
    value(q.name, claimed(from), claimed(to));
  }
  const used = s => `${s.adUse.double} + ${s.adUse.revive}`;
  value('📺 Kullanılan önizleme hakkı', used(from), used(to));
  for (const [key, name] of DNA_FIELDS) value(`🔬 DNA ${name}`, fmt(from.dna[key]), fmt(to.dna[key]));
  return out;
}

async function commitDraft() {
  if (!isAdmin() || isSandbox() || saving || !draft) return;
  if (rebaseDraft()) {
    renderAdmin();
    app.showToast('Kayıt bu sırada değişti. Değişiklik listesine bakıp yeniden kaydet.');
    return;
  }
  saving = true;
  if (!backup) takeBackup();
  adoptSave({ ...save, ...draft });
  loadDraft();
  backup.used = describeChanges(backup.data, base).length > 0;
  /* Duraklatılan bölüm artık kilitliyse o savaş sürdürülemez. */
  const needed = Math.min(MAX_STAGE, game.stage + (game.mode === 'upgrade' ? 1 : 0));
  if (game.mode !== 'lobby' && !game.isMirror && needed > save.maxStage) { app.afterSaveReplaced(); returnTo = null; }
  else if (game.mode !== 'lobby') refreshPlayerStats();
  app.refreshLobby(); renderAdmin();
  let result;
  try { result = await syncNow(); } finally { saving = false; }
  app.showToast(result.ok ? '✅ Kaydedildi: yerel + bulut' : `💾 Yerelde kaydedildi. ${result.text}`);
  renderAdmin();
}

function restoreBackup() {
  draft = clone(backup.data);
  renderAdmin();
  app.showToast('⏪ Yedek taslağa yüklendi. İşlenmesi için “Değişiklikleri Kaydet”e bas.');
}

function editorCards() {
  if (isSandbox()) {
    return [el('div', { className: 'card adm-full' }, el('h3', { textContent: '⚗️ Önce Sandbox\'tan çık' }),
      text('Kalıcı düzenleme gerçek kayıt üzerinde yapılır; sandbox açıkken kapalıdır.'),
      row(button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'btn-buy')))];
  }
  rebaseDraft();
  /* Henüz kalıcı bir şey yapılmadıysa yedek hep şu anki gerçek kayıttır. */
  if (!backup || (!backup.used && !sameSave(backup.data, save))) takeBackup();

  const restore = () => button('⏪ Değişiklik Öncesi Yedeğe Dön', restoreBackup, 'btn-back adm-restore', saving);
  const restoreTop = restore();
  const refreshBackup = button('📌 Şu Anki Kaydı Yedek Yap', () => { takeBackup(); renderAdmin(); }, 'btn-back', saving || !backup.used);
  const list = el('ul', { className: 'adm-changes' }), note = text(''), bar = el('div', { className: 'adm-save' });
  const saveButton = button('', commitDraft, 'btn-play');

  /* Sayı yazılırken de çağrılır; kartlara dokunmaz. Liste en altta durur: uzadıkça basılan düğmeler kaymaz. */
  const summarize = () => {
    const changes = describeChanges(base, draft), differs = describeChanges(backup.data, draft).length > 0;
    note.textContent = changes.length ? 'Kaydetmeden hiçbiri işlenmez:' : 'Bekleyen değişiklik yok.';
    list.replaceChildren(...changes.map(c => el('li', { textContent: c })));
    saveButton.textContent = saving ? '⏳ Kaydediliyor…' : `💾 Değişiklikleri Kaydet (Yerel + Bulut)${changes.length ? ` • ${changes.length}` : ''}`;
    saveButton.disabled = saving || !changes.length;
    restoreTop.disabled = saving || !differs;
    bar.replaceChildren(saveButton, ...(changes.length
      ? [button('Vazgeç', () => { loadDraft(); renderAdmin(); }, 'btn-back', saving)] : differs ? [restore()] : []));
  };
  summarize();
  return [
    el('div', { className: 'card adm-full adm-warn' }, el('h3', { textContent: '⚠️ Değişiklikler kendi admin hesabına kalıcı olarak işlenir' }),
      text('Aşağıdan ekle, azalt veya kaldır; “Değişiklikleri Kaydet”e basana kadar gerçek kayda hiçbir şey yazılmaz.'),
      text(`⛑️ Değişiklik öncesi yedek (${new Date(backup.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}): Bölüm ${backup.data.maxStage} • ${fmt(backup.data.gold)} 🪙 • ${backup.data.ownedSkins.length} kostüm. Sayfa yenilenene kadar bellekte durur.`, 'val'),
      row(restoreTop, refreshBackup)),
    ...saveCards(draft, renderAdmin, summarize, base),
    el('div', { className: 'card adm-full' }, el('h3', { textContent: '📝 Bekleyen Değişiklikler' }), note, list),
    bar
  ];
}

/* ==================== PANEL ==================== */
export function renderAdmin() {
  if (!nodes) return;
  nodes.tabs.replaceChildren(...[['sandbox', '⚗️ Sandbox (Geçici)'], ['editor', '💾 Kalıcı Hesap Düzenleyici']].map(([id, label]) => {
    const b = button(label, () => { tab = id; renderAdmin(); }, 'seg-btn' + (tab === id ? ' active' : ''));
    b.dataset.tab = id;
    return b;
  }));
  nodes.body.replaceChildren(...(tab === 'sandbox' ? sandboxCards() : editorCards()));
}

/* Tek giriş noktası. Yetki yoksa sessizce hiçbir şey yapmaz. */
function openPanel() {
  if (!isAdmin() || game.adRunning || document.querySelector('#conflictModal.active')) return;
  const from = app.activeScreenId();
  if (from === 'scrAdmin') return;
  returnTo = from === 'scrLobby' ? null : from;
  if (!nodes) mount();
  renderAdmin();
  app.showScreen('scrAdmin');
  app.guardTaps(); // çift dokunuşun ikincisi paneldeki bir düğmeye basmasın
}
export function closePanel() {
  const target = returnTo;
  returnTo = null;
  /* Bölüm sonu, duraklatma ve tanıtım ekranları ancak o savaş hâlâ sürüyorsa, Hesap ise sandbox kapalıyken anlamlıdır. */
  const gone = game.mode === 'lobby' && (target === 'scrEnd' || target === 'scrUpgrade' || target === 'scrIntro');
  if (!target || gone || (target === 'scrAccount' && isSandbox())) goToLobby();
  else app.openScreen(target);
  if (!isSandbox()) removePanel();
}

function mount() {
  const body = el('div', { className: 'grid' }), tabs = el('div', { className: 'seg-row adm-tabs' });
  const screen = el('div', { id: 'scrAdmin', className: 'screen' }, el('div', { className: 'container' },
    el('div', { className: 'hdr' }, el('h2', { textContent: '🛠️ Admin Paneli' }), button('← Geri Dön', closePanel, 'btn-back')), tabs, body));
  /* Yalnızca sandbox açıkken görünür; panele her ekrandan dönüş buradandır. */
  const bar = el('div', { id: 'sandboxBar', hidden: true }, el('b', { textContent: '⚗️ SANDBOX' }),
    button('🛠️ Panel', openPanel, 'adm-exit adm-open'), button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'adm-exit'));
  document.body.append(screen, bar);
  nodes = { screen, body, tabs, bar };
}
function removePanel() {
  if (!nodes) return;
  nodes.screen.remove(); nodes.bar.remove();
  nodes = null;
}

/* ==================== GİRİŞ DÜĞMELERİ ==================== */
let pauseEntry = false; // duraklatma menüsünde de düğme olsun mu
try { pauseEntry = localStorage.getItem(PAUSE_KEY) === '1'; } catch { /* yerel depolama kapalı */ }

function setPauseEntry(on) {
  pauseEntry = on;
  try { if (on) localStorage.setItem(PAUSE_KEY, '1'); else localStorage.removeItem(PAUSE_KEY); } catch { /* bu oturumda geçerli */ }
  syncEntries();
}

const entryButton = () => button('🛠️ Admin Paneli', openPanel, 'm-btn wide');
const pauseSwitch = () => el('label', { className: 'switch' },
  el('input', { type: 'checkbox', role: 'switch', checked: pauseEntry, onchange: e => setPauseEntry(e.target.checked) }),
  el('span', { textContent: 'Duraklatma menüsünde Admin kısayolunu göster' }));

/* Düğmeler index.html'de yoktur: yetki yokken gizlenmez, hiç kurulmaz. */
function syncEntries() {
  const place = (id, wanted, screen, ...build) => {
    const node = document.getElementById(id);
    if (!wanted) node?.remove();
    else if (!node) document.querySelector(`#${screen} .container`).append(el('div', { id, className: 'adm-entry' }, ...build.map(make => make())));
  };
  const admin = isAdmin();
  place('admInSettings', admin, 'scrSettings', entryButton, pauseSwitch);
  place('admInAccount', admin, 'scrAccount', entryButton);
  place('admInPause', admin && pauseEntry && game.mode === 'paused', 'scrEnd', entryButton); // yenilgi ekranı aynı sayfadır
}

/* Bulut durumu veya ekran değiştiğinde çağrılır: yetki düştüyse düğmeler, panel, sandbox ve taslak aynı anda kapanır. */
export function refreshAdmin() {
  syncEntries();
  if (isAdmin()) {
    if (!isSandbox() && app.activeScreenId() !== 'scrAdmin') removePanel(); // panelden Esc ile savaşa dönüldü
    return;
  }
  forgetEdits();
  tab = 'sandbox';
  if (!nodes) return;
  stopSandbox();
  if (app.activeScreenId() === 'scrAdmin') closePanel();
  removePanel();
}

export function initAdmin(hooks) { app = hooks; }
