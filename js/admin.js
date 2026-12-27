/* ============================================================================
 * admin.js — Admin paneli: geçici Sandbox ve kalıcı Hesap Düzenleyici.
 * Panelin DOM'u yalnızca cloud.js'teki isAdmin() doğrulanınca kurulur ve yetki
 * düştüğü anda kaldırılır. Yetkiyi veren tek yer sunucudaki profiles.role'dür.
 * ui.js'i import etmez, gerekenleri initAdmin() ile alır.
 * ==========================================================================*/
import {
  MAX_STAGE, SKINS, FORGE_ITEMS, RUNES, MASTERY_POOL, ULTS, RUN_CARDS, TRAPS, ENEMIES,
  MIRROR_LEVELS, MIRROR_TIERS, TRUE_MIRROR, mirrorKey
} from './data.js';
import { save, game, adoptSave, isSandbox, cheat, toggleCheat, enterSandbox, exitSandbox } from './state.js';
import {
  startStage, startMirror, leaveBattle, goToLobby, refreshPlayerStats, addRunCard, clearRunCards, springTrap
} from './game.js';
import { isAdmin, syncNow, requestCloudSave } from './cloud.js';

const GOLD_LIMIT = 999999999999;
const TRUE_KEY = mirrorKey(TRUE_MIRROR.level, TRUE_MIRROR.tier);
const ALL_MIRRORS = [
  ...MIRROR_LEVELS.map(level => ({ level, tiers: MIRROR_TIERS.map((name, tier) => ({ name, tier })) })),
  { level: TRUE_MIRROR.level, tiers: [{ name: 'Gerçek Ayna', tier: TRUE_MIRROR.tier }] }
];
const BOSSES = ENEMIES.filter(e => e.ai === 'boss');
const CHEATS = [['god', '🛡️ Ölümsüzlük'], ['oneHit', '💀 Tek Vuruş'], ['noCd', '⚡ Bekleme Yok']];

const fmt = n => n.toLocaleString('tr-TR');
const clampInt = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };

let app = null;       // { showScreen, activeScreenId, showToast, refreshLobby, afterSaveReplaced }
let nodes = null;     // { screen, body, tabs, bar, buttons }: panel kuruluyken dolu
let tab = 'sandbox';  // 'sandbox' | 'editor'
let returnTo = null;  // panel hangi ekrandan açıldı (null: lobi)
let saving = false;
const pick = { stage: 1, wave: 1, mirror: MIRROR_LEVELS[0], tier: 0 };

/* ==================== DOM YARDIMCILARI ==================== */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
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
/* Sandbox'ta canlı `save`, düzenleyicide taslak üzerinde çalışır. Her değişiklikten sonra changed() çağrılır. */
function toggleItem(list, id) {
  const i = list.indexOf(id);
  if (i < 0) list.push(id); else list.splice(i, 1);
}
function takeSnapshot(t, level) { t.snapshots[level] = { dmgLv: t.forge.dmg, hpLv: t.forge.hp, skinId: t.skinId }; }

function listCard(title, items, list, set, changed, locked = () => false) {
  return card(`${title} (${list.length}/${items.length})`,
    row(...items.map(it => toggle(it.name, list.includes(it.id), () => { toggleItem(list, it.id); changed(); }, locked(it)))),
    row(button('Tümünü Aç', () => { set(items.map(it => it.id)); changed(); }), button('Tümünü Kaldır', () => { set([]); changed(); })));
}

function saveCards(t, changed) {
  const gold = numberInput(10000, 0, GOLD_LIMIT, 'Altın miktarı');
  const setGold = fn => () => {
    const amount = clampInt(gold.value, 0, GOLD_LIMIT);
    if (amount === null) return;
    t.gold = clampInt(fn(amount), 0, GOLD_LIMIT);
    changed();
  };
  const stage = numberInput(t.maxStage, 1, MAX_STAGE, 'En yüksek bölüm');
  const setStage = v => { const n = clampInt(v, 1, MAX_STAGE); if (n !== null) { t.maxStage = n; changed(); } };
  const setForge = (key, lv, max) => { t.forge[key] = Math.max(0, Math.min(max, lv)); changed(); };
  const allForge = fn => () => { for (const it of FORGE_ITEMS) t.forge[it.key] = fn(it); changed(); };

  const skins = listCard('✨ Kostümler', SKINS, t.ownedSkins, ids => {
    t.ownedSkins = [...new Set([0, ...ids])];
  }, () => {
    if (!t.ownedSkins.includes(t.skinId)) t.skinId = 0;
    changed();
  }, sk => sk.id === 0);
  skins.append(el('label', { className: 'adm-label' }, 'Kuşanılan', select(
    SKINS.filter(sk => t.ownedSkins.includes(sk.id)).map(sk => [sk.id, sk.name]), t.skinId,
    v => { t.skinId = Number(v); changed(); }, 'Kuşanılan kostüm')));

  const clears = Object.keys(t.mirrorCleared).filter(k => t.mirrorCleared[k]).length;
  const setClear = (key, on) => {
    if (on) t.mirrorCleared[key] = true; else delete t.mirrorCleared[key];
    if (on && key === TRUE_KEY) t.pvpUnlocked = true; // oyundaki kuralla aynı
  };
  const eachClear = on => () => { for (const m of ALL_MIRRORS) for (const x of m.tiers) setClear(mirrorKey(m.level, x.tier), on); changed(); };
  const mirrors = card(`🪞 Ayna Kayıtları (${clears} zafer, ${Object.keys(t.snapshots).length} anlık görüntü)`,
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
          const b = toggle(m.tiers.length > 1 ? x.name[0] : x.name, on, () => { setClear(key, !on); changed(); });
          b.title = `${m.level}. bölüm aynası — ${x.name}`;
          return b;
        })))));
  mirrors.classList.add('adm-full');

  return [
    card(`🪙 Altın: ${fmt(t.gold)}`, gold,
      row(button('➕ Ekle', setGold(n => t.gold + n)), button('➖ Çıkar', setGold(n => t.gold - n)), button('= Belirle', setGold(n => n)))),
    card(`🏛️ En Yüksek Bölüm: ${t.maxStage}`, stage,
      row(button('= Belirle', () => setStage(stage.value)), ...[1, 50, 100, MAX_STAGE].map(n => button(String(n), () => setStage(n))))),
    card('⚒️ Demirci', ...FORGE_ITEMS.map(it => {
      const lv = t.forge[it.key];
      return el('div', { className: 'adm-forge' }, el('span', { textContent: `${it.name} ${lv}/${it.max}` }),
        button('−', () => setForge(it.key, lv - 1, it.max), 'adm-chip', lv <= 0), button('+', () => setForge(it.key, lv + 1, it.max), 'adm-chip', lv >= it.max),
        button('0', () => setForge(it.key, 0, it.max)), button('Max', () => setForge(it.key, it.max, it.max)));
    }), row(button('Tümü Max', allForge(it => it.max)), button('Tümünü Sıfırla', allForge(() => 0)))),
    skins,
    listCard('💍 Rünler', RUNES, t.runes, ids => { t.runes = ids; }, changed),
    listCard('🌟 Ustalıklar', MASTERY_POOL, t.masteries, ids => { t.masteries = ids; }, changed),
    card('⚡ Ulti', row(toggle('Yok', !t.ultId, () => { t.ultId = null; changed(); }),
      ...ULTS.map(u => toggle(u.name, t.ultId === u.id, () => { t.ultId = u.id; changed(); })))),
    card('⚔️ Online PvP Kilidi', text('Kapatınca Gerçek Ayna zaferi de kaldırılır; o zafer kilidi her açılışta yeniden açar.'),
      row(toggle(t.pvpUnlocked ? '🔓 Açık' : '🔒 Kapalı', t.pvpUnlocked, () => {
        t.pvpUnlocked = !t.pvpUnlocked;
        if (!t.pvpUnlocked) setClear(TRUE_KEY, false);
        changed();
      }))),
    mirrors
  ];
}
let mirrorsOpen = false;

/* ==================== SANDBOX ==================== */
function startSandbox() {
  if (!isAdmin()) return;
  if (!enterSandbox()) { app.showToast('Kayıt hâlâ yükleniyor, birkaç saniye sonra tekrar dene.'); return; }
  pick.stage = save.maxStage;
  document.body.classList.add('sandbox-on');
  nodes.bar.hidden = false;
  app.showToast('🧪 Sandbox açık: gerçek kaydın kilitlendi.');
  renderAdmin();
}
/* Deneme savaşı biter, gerçek kayıt bellekteki yedekten olduğu gibi döner. */
function stopSandbox() {
  if (!isSandbox()) return;
  clearRunCards();
  leaveBattle();
  exitSandbox();
  document.body.classList.remove('sandbox-on');
  if (nodes) nodes.bar.hidden = true;
  app.afterSaveReplaced();
  goToLobby();
  app.showToast('✅ Gerçek kaydına döndün.');
  requestCloudSave();
}

function sandboxCards() {
  if (!isSandbox()) {
    return [el('div', { className: 'card adm-full' }, el('h3', { textContent: '🧪 Geçici Test Modu' }),
      text('Gerçek kaydının yedeği bellekte tutulur; sandbox açıkken cihaza ve buluta hiçbir şey yazılmaz. Çıkınca veya sayfa yenilenince gerçek kaydın aynen döner.'),
      button('🧪 SANDBOX\'I BAŞLAT', startSandbox, 'btn-play'))];
  }
  const changed = () => { if (game.mode !== 'lobby') refreshPlayerStats(); app.refreshLobby(); renderAdmin(); };
  const paused = game.mode === 'paused';

  const stage = numberInput(pick.stage, 1, MAX_STAGE, 'Başlatılacak bölüm');
  const wave = select([[1, '1. Dalga'], [2, '2. Dalga / Boss']], pick.wave, v => { pick.wave = Number(v); }, 'Dalga');
  stage.onchange = () => { pick.stage = clampInt(stage.value, 1, MAX_STAGE) ?? pick.stage; renderAdmin(); };
  const boss = BOSSES.find(b => b.stage === pick.stage);
  const tiers = ALL_MIRRORS.find(m => m.level === pick.mirror).tiers;
  if (!tiers.some(x => x.tier === pick.tier)) pick.tier = tiers[0].tier;

  return [
    el('div', { className: 'card adm-full' }, el('h3', { textContent: '🧪 Sandbox Açık' }),
      text('Buradaki hiçbir değişiklik kaydedilmez.' + (paused ? ' Duraklatılan savaş artık deneme savaşıdır.' : '')),
      row(button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'btn-buy'))),
    card('⚔️ Bölüm Başlat', row(stage, wave),
      text(boss ? `👑 2. dalgada boss: ${boss.name}` : 'Bu bölümde boss yok; 2. dalga normal rakiplerle başlar.'),
      row(...BOSSES.map(b => button(`👑 ${b.stage}`, () => { pick.stage = b.stage; pick.wave = 2; renderAdmin(); }))),
      button('▶ Bölümü Başlat', () => {
        pick.stage = clampInt(stage.value, 1, MAX_STAGE) ?? pick.stage;
        startStage(pick.stage, false, pick.wave); // eklenen koşu kartları korunur
      }, 'btn-play')),
    card('🪞 Ayna Düellosu Başlat', row(
      select(ALL_MIRRORS.map(m => [m.level, m.level === TRUE_MIRROR.level ? '200 — Gerçek Ayna' : `${m.level}. bölüm`]), pick.mirror,
        v => { pick.mirror = Number(v); renderAdmin(); }, 'Ayna bölümü'),
      select(tiers.map(x => [x.tier, x.name]), pick.tier, v => { pick.tier = Number(v); }, 'Zorluk kademesi')),
    button('▶ Düelloyu Başlat', () => startMirror(pick.mirror, pick.tier), 'btn-play')),
    card('🛡️ Hileler', row(...CHEATS.map(([key, label]) => toggle(label, cheat(key), () => { toggleCheat(key); renderAdmin(); })))),
    card('🃏 Koşu Kartları', text('Sıradaki bölümlerde de geçerli kalır. Ayna Düellosu kartsız başlar; düelloda duraklatıp ekleyebilirsin.'),
      row(...RUN_CARDS.map(c => button(`${c.title} ${game.runBuffs.picks[c.id] || 0}/${c.max}`, () => {
        if (!addRunCard(c.id)) app.showToast('Bu kart üst sınırına ulaştı.');
        renderAdmin();
      }))), row(button('Kartları Sıfırla', () => { clearRunCards(); renderAdmin(); }))),
    card('⚠️ Tuzak Tetikle', text(paused ? 'Tuzak, devam ettiğinde uyarısıyla birlikte başlar.' : 'Önce bir savaş başlat, sonra ⏸ duraklatıp buraya dön.'),
      row(...TRAPS.map(t => button(t.tag, () => {
        if (springTrap(t.id)) app.showToast(`⚠️ ${t.name} eklendi (${game.hazards.length} etkin).`);
      }, 'adm-chip', !paused)))),
    ...saveCards(save, changed)
  ];
}

/* ==================== HESAP DÜZENLEYİCİ ==================== */
/* Düzenlenen alanlar. Ses/grafik gibi ayarlar taslağa girmez, kaydederken güncel hâlleri korunur. */
const EDIT_KEYS = ['gold', 'maxStage', 'skinId', 'ownedSkins', 'forge', 'runes', 'masteries', 'ultId', 'snapshots', 'mirrorCleared', 'pvpUnlocked'];
const editable = s => JSON.parse(JSON.stringify(Object.fromEntries(EDIT_KEYS.map(k => [k, s[k]]))));
const signature = s => JSON.stringify(EDIT_KEYS.map(k => s[k]));
let base = null, draft = null; // base: taslağın dayandığı gerçek kayıt
function loadDraft() { base = editable(save); draft = editable(save); }
const saveMoved = () => signature(save) !== signature(base); // başka sekme veya bulut kaydı değiştirdi

function describeChanges(from, to) {
  const out = [];
  const value = (label, a, b) => { if (a !== b) out.push(`${label}: ${a} → ${b}`); };
  const list = (label, a, b, name) => {
    const diff = [...b.filter(x => !a.includes(x)).map(x => `+${name(x)}`), ...a.filter(x => !b.includes(x)).map(x => `−${name(x)}`)];
    if (diff.length) out.push(`${label}: ${diff.join(', ')}`);
  };
  const nameIn = items => id => items.find(it => it.id === id)?.name ?? id;
  value('🪙 Altın', fmt(from.gold), fmt(to.gold));
  value('🏛️ En yüksek bölüm', from.maxStage, to.maxStage);
  for (const it of FORGE_ITEMS) value(it.name, from.forge[it.key], to.forge[it.key]);
  list('✨ Kostüm', from.ownedSkins, to.ownedSkins, nameIn(SKINS));
  value('✨ Kuşanılan', SKINS[from.skinId].name, SKINS[to.skinId].name);
  list('💍 Rün', from.runes, to.runes, nameIn(RUNES));
  list('🌟 Ustalık', from.masteries, to.masteries, nameIn(MASTERY_POOL));
  value('⚡ Ulti', nameIn(ULTS)(from.ultId) ?? 'Yok', nameIn(ULTS)(to.ultId) ?? 'Yok');
  const cleared = s => Object.keys(s.mirrorCleared).filter(k => s.mirrorCleared[k]);
  list('🪞 Ayna zaferi', cleared(from), cleared(to), k => k.replace('_', '. bölüm/'));
  const shots = s => Object.entries(s.snapshots).map(([lv, x]) => `${lv}: ⚔️${x.dmgLv} 🛡️${x.hpLv} ${SKINS[x.skinId].name}`);
  list('📸 Ayna görüntüsü', shots(from), shots(to), x => x);
  value('⚔️ Online PvP', from.pvpUnlocked ? 'Açık' : 'Kapalı', to.pvpUnlocked ? 'Açık' : 'Kapalı');
  return out;
}

async function commitDraft() {
  if (!isAdmin() || isSandbox() || saving || !draft) return;
  if (saveMoved()) {
    loadDraft(); renderAdmin();
    app.showToast('Kayıt bu sırada değişti; düzenleyici yenilendi.');
    return;
  }
  saving = true;
  adoptSave({ ...save, ...draft });
  loadDraft();
  if (game.mode !== 'lobby') refreshPlayerStats();
  app.refreshLobby(); renderAdmin();
  const result = await syncNow();
  saving = false;
  app.showToast(result.ok ? '✅ Kaydedildi: yerel + bulut' : `💾 Yerelde kaydedildi. ${result.text}`);
  renderAdmin();
}

function editorCards() {
  if (isSandbox()) {
    return [el('div', { className: 'card adm-full' }, el('h3', { textContent: '🧪 Önce Sandbox\'tan çık' }),
      text('Kalıcı düzenleme gerçek kayıt üzerinde yapılır; sandbox açıkken kapalıdır.'),
      row(button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'btn-buy')))];
  }
  if (!draft || (saveMoved() && describeChanges(base, draft).length === 0)) loadDraft();
  const changes = describeChanges(base, draft);
  return [
    el('div', { className: 'card adm-full adm-warn' }, el('h3', { textContent: '⚠️ Değişiklikler kendi admin hesabına kalıcı olarak işlenir' }),
      text(changes.length ? 'Kaydedilmeyi bekleyen değişiklikler:' : 'Aşağıdan düzenle; kaydet düğmesine basana kadar hiçbir şey değişmez.'),
      el('ul', { className: 'adm-changes' }, ...changes.map(c => el('li', { textContent: c })))),
    ...saveCards(draft, renderAdmin),
    el('div', { className: 'adm-save' },
      button(saving ? '⏳ Kaydediliyor…' : `💾 Değişiklikleri Kaydet (Yerel + Bulut)${changes.length ? ` • ${changes.length}` : ''}`, commitDraft, 'btn-play', saving || !changes.length),
      changes.length ? button('Vazgeç', () => { loadDraft(); renderAdmin(); }, 'btn-back', saving) : null)
  ];
}

/* ==================== PANEL ==================== */
export function renderAdmin() {
  if (!nodes) return;
  nodes.tabs.replaceChildren(...[['sandbox', '🧪 Sandbox (Geçici)'], ['editor', '⚙️ Hesap Düzenleyici (Kalıcı)']].map(([id, label]) => {
    const b = button(label, () => { tab = id; renderAdmin(); }, 'seg-btn' + (tab === id ? ' active' : ''));
    b.dataset.tab = id;
    return b;
  }));
  nodes.body.replaceChildren(...(tab === 'sandbox' ? sandboxCards() : editorCards()));
}

function openPanel() {
  if (!isAdmin()) return;
  const from = app.activeScreenId();
  returnTo = from === 'scrLobby' ? null : from;
  renderAdmin();
  app.showScreen('scrAdmin');
}
function closePanel() {
  if (returnTo && game.mode !== 'lobby') app.showScreen(returnTo); else goToLobby();
}

function mount() {
  const body = el('div', { className: 'grid' }), tabs = el('div', { className: 'seg-row adm-tabs' });
  const screen = el('div', { id: 'scrAdmin', className: 'screen' }, el('div', { className: 'container' },
    el('div', { className: 'hdr' }, el('h2', { textContent: '🛠️ Admin Paneli' }), button('← Geri Dön', closePanel, 'btn-back')), tabs, body));
  const bar = el('div', { id: 'sandboxBar', hidden: true }, el('b', { textContent: '🧪 SANDBOX' }),
    button('↩ Sandbox\'tan Çık & Gerçek Kayda Dön', stopSandbox, 'adm-exit'));
  const inLobby = button('🛠️ Admin Paneli', openPanel, 'm-btn admin-btn');
  const inPause = button('🛠️ Admin Paneli', openPanel, 'm-btn wide admin-btn');
  inLobby.id = 'btnAdmin'; inPause.id = 'btnAdminPause';
  document.querySelector('#scrLobby .menu-grid').append(inLobby);
  document.getElementById('btnEndLobby').before(inPause);
  document.body.append(screen, bar);
  nodes = { screen, body, tabs, bar, buttons: [inLobby, inPause] };
}
function unmount() {
  const { screen, bar, buttons } = nodes;
  nodes = null; draft = null; tab = 'sandbox'; // önce: aşağıdakiler bulut kancasını yeniden tetikleyebilir
  stopSandbox();
  if (app.activeScreenId() === 'scrAdmin') closePanel();
  for (const node of [screen, bar, ...buttons]) node.remove();
}

/* Bulut durumu her değiştiğinde çağrılır: panel yalnızca yetki doğrulanmışken vardır. */
export function refreshAdmin() {
  if (isAdmin() === (nodes !== null)) return;
  if (nodes) unmount(); else mount();
}
export function initAdmin(hooks) { app = hooks; refreshAdmin(); }
