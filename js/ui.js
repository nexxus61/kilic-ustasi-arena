/* ============================================================================
 * ui.js — Giriş noktası: lobi, alt ekranlar, HUD, buton bağlantıları ve
 * uygulama yaşam döngüsü (arka plan / geri dönüş). En üst katmandır; hiçbir
 * modül ui.js'i import etmez.
 * ==========================================================================*/
import { APP_VERSION } from './config.js';
import { ICON, rich, withIcons } from './icons.js';
import { initUpdate, isUpdateReady, checkForUpdate, checkQuietly, applyUpdate } from './update.js';
import {
  MAX_STAGE, WAVES_PER_STAGE, SKINS, FORGE_ITEMS, RUNES, MASTERY_POOL, ULTS, SHOP_PACKS, DAILY_REWARDS,
  QUEST_DEFS, ENEMIES, ENEMIES_BY_STAGE, styleOf, TRAPS, MASTERY_MILESTONES, ULT_STAGE, MIRROR_LEVELS, MIRROR_TIERS, MIRROR_UNLOCK_OFFSET,
  TRUE_MIRROR, PVP_UNLOCK_TEXT, DUEL, METEOR, MIRROR_AI, AD_LIMITS, SPEND_HINT, BOSS_FIRST_CLEAR, DAILY_SCALE, dailyScale, forgeCost,
  mirrorKey, mirrorReward, trapLastStage
} from './data.js';
import {
  save, persist, setSaveNotifier, setSafePointListener, hydrateFromIDB, adoptNewerLocalSave, resetSave, exportSaveCode,
  readSaveCode, loadSave, backupSave, readBackup, storageDiag, todayStr, dailyClaimed, ensureDailyReset, pendingMasteries, masteryChoices, pickMastery, isUltPending,
  resetMasteries, pickUlt, isSandbox, isSpendingSkewed, adsLeft, readRun, clearRun, restampRun, resolveText, runCardCount, game, player, skin, ult, isActive
} from './state.js';
import { DEVICE_KEY, bindGuard, gfxLevel, guardOn, guardSteps, gfxProfile, setGfx, setGuard, restoreDevice, rereadDevice } from './quality.js';
import { ensureAudio, suspendAudio, resumeAudio, canVibrate, buzz } from './audio.js';
import { resize } from './renderer.js';
import {
  bindUi, initInput, startLoop, startStage, startMirror, retry, resumeBattle,
  pauseBattle, pauseForMenu, beginBattle, leaveBattle, goToLobby, revive, doubleClearGold,
  checkpoint, resumeRun
} from './game.js';
import { mirrorSnapshot } from './mirror.js';
import { initWardrobe, renderWardrobe, openWardrobe, closeWardrobe, stepWardrobe } from './wardrobe.js';
import { openEncounter, renderEncounter, closeEncounter, stepEncounter } from './encounter.js';
import { bindCloud, startCloud, cloudInfo, requestCloudSave, flushCloudSave, cloudResumed, refreshRole, refreshServerDay, OUTDATED_TEXT } from './cloud.js';
import { initAccount, refreshAccount, renderAccount, saveFacts } from './account.js';
import { initAdmin, refreshAdmin, renderAdmin, closePanel } from './admin.js';

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('tr-TR');
const setDisplay = (id, value) => { $(id).style.display = value; };

/* ==================== EKRAN GEÇİŞLERİ ==================== */
let current = 'scrLobby'; // açık ekranın kimliği, savaşta null: her karede DOM taranmasın
function hideScreens() { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); current = null; }
function showScreen(id) {
  hideScreens(); $(id).classList.add('active'); $(id).scrollTop = 0; current = id;
  if (id !== 'scrSkins') closeWardrobe();
  if (camp) placeCampBar(id);
  if (id === 'scrSettings' || id === 'scrAccount') refreshRole(); // admin düğmesi burada: yetki sunucuda değişmiş olabilir
}
const activeScreenId = () => current;
/* Savaş dışında her karede: yalnızca açık ekranın canlı sahneleri işler. */
function idleFrame(dt) {
  if (document.hidden) return;
  if (current === 'scrSkins') stepWardrobe(dt); else if (current === 'scrIntro') stepEncounter(dt);
}

function makeCard(html, cls = '') {
  const d = document.createElement('div');
  d.className = `card ${cls}`.trim();
  d.innerHTML = withIcons(html);
  return d;
}
function fillGrid(id, nodes) { $(id).replaceChildren(...nodes); }

let toastTimer = null;
function showToast(msg) {
  const el = rich($('toast'), msg);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

/* ==================== ONAY PENCERESİ ==================== */
/* Onaylanırsa true; vazgeçilirse veya soru geçersizleşirse (kayıt değişti) false. pair: yan yana karşılaştırılan kartlar. */
let settleAsk = null, askedFrom = null;
function ask({ title, body, yes, no = 'Vazgeç', pair = [] }) {
  closeAsk(false);
  askedFrom = document.activeElement;
  $('askTitle').textContent = title;
  $('askText').textContent = body;
  $('btnAskYes').textContent = yes;
  $('btnAskNo').textContent = no;
  $('askPair').replaceChildren(...pair);
  $('askPair').hidden = !pair.length;
  $('askModal').classList.add('active');
  $('askModal').scrollTop = 0;
  $('btnAskNo').focus({ preventScroll: true });
  return new Promise(resolve => { settleAsk = resolve; });
}
function closeAsk(answer) {
  if (!settleAsk) return;
  const settle = settleAsk;
  settleAsk = null;
  $('askModal').classList.remove('active');
  askedFrom?.focus({ preventScroll: true });
  settle(answer);
}

/* ==================== HUD ==================== */
/* Her karede çağrılır. Önce ham sayı karşılaştırılır; metin ancak ekranda görünen değer değişince üretilir ve yazılır. */
const HUD_IDS = ['hudMode', 'hudGoldNum', 'hpFill', 'hpTxt', 'waveTitle', 'waveSub', 'hudResolve', 'hudTraps', 'comboBadge', 'cdDash', 'cdSpin', 'cdUlt'];
const hud = Object.fromEntries(HUD_IDS.map(id => [id, $(id)])), shown = {};
function changed(key, value) {
  if (shown[key] === value) return false;
  shown[key] = value;
  return true;
}
function hudCooldown(id, v) {
  const on = v > 0.05;
  if (changed(id, on)) hud[id].style.display = on ? 'flex' : 'none';
  if (on && changed(`${id}T`, Math.round(v * 10))) hud[id].textContent = v.toFixed(1);
}
function hudTraps() {
  const { activeTraps, trapTimers } = game;
  if (changed('traps', activeTraps)) {
    hud.hudTraps.replaceChildren(...activeTraps.map(() => Object.assign(document.createElement('span'), { className: 'trap-pill' })));
    shown.trapSec = [];
  }
  for (let i = 0; i < activeTraps.length; i++) {
    const sec = Math.max(0, Math.ceil(trapTimers[i]));
    if (shown.trapSec[i] === sec) continue;
    shown.trapSec[i] = sec;
    hud.hudTraps.children[i].textContent = `⚠️ ${activeTraps[i].tag} ${sec}s`;
  }
}
function mirrorTitle() {
  return game.mirrorLvl === TRUE_MIRROR.level
    ? 'Gerçek Ayna'
    : `Ayna Sv.${game.mirrorLvl} (${MIRROR_TIERS[game.mirrorTierIdx]})`;
}
function updateHud() {
  const bot = game.mirrorBot, duel = game.isMirror;
  if (changed('mode', duel ? -(game.mirrorLvl * 10 + game.mirrorTierIdx) : game.stage)) hud.hudMode.textContent = duel ? mirrorTitle() : `Bölüm ${game.stage}`;
  if (changed('gold', save.gold)) hud.hudGoldNum.textContent = fmt(save.gold);
  const full = Math.round(Math.max(0, Math.min(1, player.hp / player.maxHp)) * 1000);
  if (changed('hp', full)) hud.hpFill.style.transform = `scaleX(${full / 1000})`;
  const hp = Math.ceil(player.hp), shield = Math.ceil(player.shield);
  if (changed('hpNow', hp) | changed('hpMax', player.maxHp) | changed('shield', shield)) hud.hpTxt.textContent = `${hp} / ${player.maxHp}` + (shield > 0 ? ` (+${shield}🛡️)` : '');
  if (changed('wave', duel ? 0 : game.wave)) hud.waveTitle.textContent = duel ? '1v1 DÜELLO' : `Dalga ${game.wave} / ${WAVES_PER_STAGE}`;
  const left = bot ? Math.max(0, Math.ceil(bot.hp)) : game.enemies.length + game.spawnQueue.length;
  if (changed('duel', !!bot) | changed('left', left)) hud.waveSub.textContent = bot ? `Rakip Can: ${left}` : `Kalan: ${left}`;
  const resolve = resolveText();
  if (changed('resolve', resolve)) { hud.hudResolve.textContent = resolve; hud.hudResolve.style.display = resolve ? '' : 'none'; }
  hudTraps();
  const combo = game.combo >= 3;
  if (combo && changed('combo', game.combo)) hud.comboBadge.textContent = `${game.combo}x KOMBO!`;
  if (changed('comboOn', combo)) hud.comboBadge.style.opacity = combo ? '1' : '0';
  hudCooldown('cdDash', player.dashCd);
  hudCooldown('cdSpin', player.spinCd);
  hudCooldown('cdUlt', player.ultCd);
}

/* ==================== SAVAŞ EKRANI KANCALARI ==================== */
function showBattle() {
  endCamp();
  hideScreens();
  closeWardrobe(); closeEncounter();
  refreshAdmin();
  updateHud();
  document.body.classList.add('in-battle');
  setDisplay('hud', 'block');
  setDisplay('touchControls', 'block');
  setDisplay('btnUlt', ult() ? 'flex' : 'none');
  setDisplay('ftueBanner', !save.ftueDone && !game.isMirror && game.stage === 1 ? 'block' : 'none');
}
function hideBattle() {
  document.body.classList.remove('in-battle');
  for (const id of ['hud', 'touchControls', 'ftueBanner']) setDisplay(id, 'none');
}

/* Savaş biter bitmez açılan ekranda, hâlâ vuruş yapan parmak/fare yanlışlıkla kart veya düğme seçmesin. */
const TAP_GUARD_MS = 600;
let tapGuardUntil = 0;
function guardTaps() { tapGuardUntil = performance.now() + TAP_GUARD_MS; }

/* Savaş, tanıtım kapatılana kadar bekler; Ayarlar'a gidip dönülse de kart aynı yerde durur. */
function showIntro(list) {
  openEncounter(list);
  showScreen('scrIntro');
  refreshAdmin();
  guardTaps();
  $('btnIntroStart').focus({ preventScroll: true });
}

/* `stop` varsa (bölge finali) kart yalnızca seçilir; yola devam veya Demirci alttaki iki düğmedendir. */
function showStageClear({ title, sub, choices, stop }) {
  rich($('upgTitle'), title);
  rich($('upgSub'), sub);
  $('upgFirst').hidden = !game.firstClearGold;
  if (game.firstClearGold) rich($('upgFirst'), `👑 İlk Kesim Ödülü: +${fmt(game.firstClearGold)} 🪙`);
  refreshAdDouble();
  fillGrid('upgGrid', choices.map(c => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = withIcons(`<h3>${c.title}</h3><p>${c.desc}</p>`);
    if (stop) b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      if (game.mode !== 'upgrade') return;
      if (stop) selectStopCard(b, c); else if (c.endsRun) guardRun('Düelloya kartsız başlanır.', 'Düelloya Başla', () => c.pick()); else c.pick();
    };
    return b;
  }));
  stopCard = null;
  $('upgStop').hidden = !stop;
  if (stop) {
    $('btnStopGo').textContent = `▶ Bölüm ${stop.stage}'e Devam`;
    $('btnStopGo').onclick = () => leaveStop(stop.go);
    $('btnStopForge').onclick = () => leaveStop(() => openCamp(stop));
    markStopButtons();
  }
  showScreen('scrUpgrade');
  guardTaps();
}

/* Kalan hak düğmede yazar; hak yoksa düğme sönük kalır, neden sönük olduğu okunur. Sıralamalı modda kapalıdır. */
function refreshAdDouble() {
  const b = $('btnAdDoubleGold');
  b.hidden = game.rankedMode;
  if (game.rankedMode) { b.disabled = true; return; }
  const left = adsLeft('double');
  b.disabled = game.doubledThisClear || left < 1;
  rich(b, game.doubledThisClear ? `✅ +${game.lastClearBonus} 🪙 EKSTRA ALTIN EKLENDİ!`
    : left < 1 ? '📺 Bugünkü 2× bonus hakların bitti • yarın yenilenir'
      : `📺 Ödüllü Reklam İzle — +${game.lastClearBonus} 🪙 Ekstra Altın Al (Önizleme • Bugün ${left}/${AD_LIMITS.double})`);
}

/* ==================== DEMİRCİ MOLASI ==================== */
/* 40/80/120/160. bölümlerin sonunda koşu kartları silinmeden alışveriş yapılır. game.mode 'upgrade' kalır:
 * koşu bitmemiştir, "Savaşa Dön" sıradaki bölümü aynı kartlarla başlatır. */
const CAMP_SCREENS = [['scrForge', '⚒️ Demirci'], ['scrRunes', '💍 Rünler'], ['scrSkins', '✨ Kostümler']];
let stopCard = null; // seçilen ama henüz işlenmeyen kart
let camp = null;     // mola sürerken { stage, go }

function markStopButtons() {
  for (const id of ['btnStopGo', 'btnStopForge']) $(id).setAttribute('aria-disabled', String(!stopCard));
}
function selectStopCard(node, card) {
  stopCard = card;
  for (const b of $('upgGrid').children) b.setAttribute('aria-pressed', String(b === node));
  markStopButtons();
}
function leaveStop(then) {
  if (game.mode !== 'upgrade') return;
  if (!stopCard) { showToast('🃏 Önce yukarıdan bir kart seç.'); return; }
  const card = stopCard;
  stopCard = null; // çift dokunuş kartı iki kez işlemesin
  card.pick(); then();
}
function openCamp(stop) {
  camp = stop;
  $('campText').textContent = `🃏 Koşu kartların korunuyor • Sırada: Bölüm ${stop.stage}`;
  $('campTabs').replaceChildren(...CAMP_SCREENS.map(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.textContent = label; b.dataset.camp = id;
    b.onclick = () => openScreen(id);
    return b;
  }));
  $('campBar').hidden = false;
  labelCampBacks('⚔️ Savaşa Dön');
  openScreen('scrForge');
  guardTaps();
}
/* Tek çubuk vardır; hangi alışveriş ekranı açıksa onun başlığının altına taşınır. */
function placeCampBar(id) {
  if (!CAMP_SCREENS.some(([x]) => x === id)) return;
  $(id).querySelector('.hdr').after($('campBar'));
  for (const b of $('campTabs').children) {
    b.classList.toggle('active', b.dataset.camp === id);
    b.setAttribute('aria-current', b.dataset.camp === id ? 'page' : 'false');
  }
}
function labelCampBacks(text) {
  for (const [id] of CAMP_SCREENS) {
    const back = $(id).querySelector('[data-back]');
    back.textContent = text; back.classList.toggle('fight', camp !== null);
  }
}
function endCamp() {
  if (!camp) return;
  camp = null;
  $('campBar').hidden = true;
  labelCampBacks('← Lobi');
}
function goBack() {
  if (!camp) { goToLobby(); return; }
  const { go } = camp;
  endCamp(); go();
}

function showEnd({ title, desc, isPause, canRevive, next }) {
  rich($('endTitle'), title);
  rich($('endDesc'), desc);
  $('btnRetry').textContent = isPause ? '▶ DEVAM ET' : '🔁 TEKRAR DENE';
  setDisplay('btnAdRevive', canRevive ? 'block' : 'none');
  if (canRevive) {
    const left = adsLeft('revive');
    $('btnAdRevive').disabled = left < 1;
    $('btnAdRevive').textContent = left < 1 ? '📺 Bugünkü canlanma hakların bitti • yarın yenilenir'
      : `📺 Ödüllü Reklam İzle — %65 Canla Devam Et (Önizleme • Bugün ${left}/${AD_LIMITS.revive})`;
  }
  $('endHint').hidden = isPause || game.isMirror || game.stage < SPEND_HINT.from || game.stage > SPEND_HINT.to || !isSpendingSkewed();
  $('btnNextTier').hidden = !next;
  if (next) { $('btnNextTier').textContent = `⏭️ Sonraki Kademe: ${next.name}`; $('btnNextTier').onclick = () => { if (game.mode === 'ended') next.go(); }; }
  showScreen('scrEnd');
  refreshAdmin();
  if (!isPause) { guardTaps(); requestCloudSave(); } // yenilgide kazanılan altın
}

/* Koşu, çıkınca kaydedilir ve lobiden sürdürülür. Yalnızca cihazın deposu kapalıysa kartlar kaybolur: o zaman önce sorulur.
 * Yenilgide sorulmaz, kartlar zaten gitti. Sandbox'ta da sorulmaz: oradaki kartlar sıradaki denemeye taşınır. */
async function leaveRun(then) {
  const n = runCardCount();
  if (n > 0 && !isSandbox() && !game.isMirror && !game.rankedMode && (game.mode === 'upgrade' || game.mode === 'paused') && !readRun()
    && !await ask({ title: '🃏 Koşu Kartları', body: `Koşu kartların (${n}) bu cihazda saklanamadı ve sıfırlanır. Çıkılsın mı?`, yes: 'Çık', no: 'Koşuda Kal' })) return;
  then();
}

/* ==================== KAYITLI KOŞU ==================== */
const runLabel = run => `Bölüm ${run.stage} · ${run.cards} kart${run.open && run.offer?.length ? ' + 1 seçim' : ''}`;
/* Kayıtlı koşuyu bitiren her iş (molanın dışında alışveriş, başka savaş, ustalık sıfırlama) buradan geçer: önce sorar.
 * Bölge finali molasında alışveriş serbesttir. */
async function guardRun(why, yes, then) {
  if (camp) { then(); restampRun(); return; }
  const run = readRun();
  if (run && !await ask({ title: '🃏 Kayıtlı Koşu Sıfırlansın mı?', body: `${why} Kayıtlı koşun (${runLabel(run)}) sona erer ve kartların sıfırlanır.`, yes, no: 'Vazgeç' })) return;
  if (run) clearRun();
  then();
  refreshRunButton();
}
const guardBuy = then => guardRun('Koşu sürerken lobiden alışveriş yapılamaz; kartların yalnızca bölge finali molasında korunur.', 'Satın Al ve Sıfırla', then);
const guardFight = then => guardRun('Yeni bir savaşa başlıyorsun.', 'Başla ve Sıfırla', then);
function refreshRunButton() {
  const run = readRun();
  $('btnResume').hidden = $('runNote').hidden = !run;
  if (run) $('btnResume').replaceChildren('🃏 KOŞUYA DEVAM ET', Object.assign(document.createElement('small'), { textContent: ` (${runLabel(run)})` }));
  $('btnPlay').textContent = save.maxStage === 1 && !save.ftueDone ? '⚔️ HEMEN İLK SAVAŞA BAŞLA'
    : `⚔️ ${run ? 'YENİ KOŞU' : 'DEVAM ET'}: BÖLÜM ${save.maxStage}`;
}

/* ==================== ÖDÜLLÜ REKLAM ÖNİZLEMESİ ==================== */
function runAdPreview(desc, onReward) {
  if (game.adRunning) return;
  game.adRunning = true;
  rich($('adText'), desc);
  let left = 3;
  $('adCount').textContent = left;
  $('adModal').classList.add('active');
  const iv = setInterval(() => {
    if (document.hidden) return; // arka planda sayma: oyun kullanıcı yokken başlamasın
    left--;
    if (left > 0) { $('adCount').textContent = left; return; }
    clearInterval(iv);
    $('adModal').classList.remove('active');
    game.adRunning = false;
    onReward();
  }, 800);
}

/* ==================== LOBİ ==================== */
function hasPendingDailyOrQuest() {
  ensureDailyReset();
  return !dailyClaimed()
    || QUEST_DEFS.some(q => !save.questsClaimed[q.id] && (save.quests[q.id] || 0) >= q.target);
}

/* Sayılar veri dizilerinden okunur; içerik eklenince metinler kendiliğinden güncellenir. */
function renderStaticCounts() {
  $('heroSub').textContent = `${MAX_STAGE} Bölüm • ${ENEMIES.length} Rakip • ${TRAPS.length} Tuzak • ${SKINS.length} Kostüm • Ayna Düellosu`;
  $('menuStages').textContent = `🗺️ Bölümler (${MAX_STAGE})`;
  $('menuForge').textContent = `⚒️ Demirci (${FORGE_ITEMS.length})`;
  $('menuSkins').textContent = `✨ Kostümler (${SKINS.length})`;
  $('guideTitle').textContent = `👹 Rakipler (${ENEMIES.length}) & ⚠️ Tuzaklar (${TRAPS.length})`;
  $('lbVersion').textContent = $('setVersion').textContent = `v${APP_VERSION}`;
}

/* Üstteki aç/kapa düğmeleri. Titreşme düğmesi ekran sarsıntısı ile cihaz titreşimini birlikte yönetir; biri açıksa açık görünür. */
const feelOn = () => save.shakeOn || (canVibrate && save.hapticOn);
function refreshTools() {
  for (const [id, on] of [['btnMusic', save.musicOn], ['btnSfx', save.sfxOn], ['btnShake', feelOn()]]) {
    $(id).classList.toggle('off', !on);
    $(id).setAttribute('aria-pressed', String(on));
  }
}

function refreshLobby() {
  $('lbGold').textContent = fmt(save.gold);
  $('lbStage').textContent = `${save.maxStage}/${MAX_STAGE}`;
  $('lbSkin').textContent = skin().name;
  $('lbMastery').textContent = save.masteries.length + (save.ultId ? '+Ulti' : '');
  $('lbDna').textContent = save.dna.attacks + save.dna.dashes + save.dna.spins;
  refreshRunButton();
  $('btnPvp').classList.toggle('locked', !save.pvpUnlocked);
  $('btnPvp').textContent = save.pvpUnlocked ? '⚔️ Online PvP (Açık • Yakında)' : '⚔️ Online PvP (Kilitli)';
  refreshTools();
  $('dotDaily').classList.toggle('on', hasPendingDailyOrQuest());
  $('dotMastery').classList.toggle('on', pendingMasteries() > 0 || isUltPending());
  refreshAccount();
}

/* ==================== ALT EKRANLAR ==================== */
function renderDaily() {
  refreshServerDay();
  ensureDailyReset();
  const claimedToday = dailyClaimed();
  const week = DAILY_REWARDS.length;
  const curIdx = save.dailyStreak % week, scale = dailyScale(save.maxStage), today = DAILY_REWARDS[curIdx] * scale;
  const next = DAILY_SCALE.find(([from]) => from > save.maxStage);
  $('dailyNote').textContent = `Ödül ve görev altını ilerledikçe büyür: şu an ×${scale}` + (next ? `, ${next[0]}. bölümde ×${next[1]}.` : ' (en yüksek).');
  const completed = claimedToday && save.dailyStreak > 0 ? ((save.dailyStreak - 1) % week) + 1 : curIdx;

  fillGrid('dailyStrip', DAILY_REWARDS.map((rew, i) => {
    const done = i < completed, isToday = !claimedToday && i === curIdx;
    const box = document.createElement('div');
    box.className = 'day-box' + (done ? ' done' : '') + (isToday ? ' today' : '');
    box.innerHTML = withIcons(`<b>Gün ${i + 1}</b><div class="rew">🪙 ${fmt(rew * scale)}</div><div class="state">${done ? '✅ Alındı' : isToday ? 'Bugün!' : '🔒'}</div>`);
    return box;
  }));

  const btn = $('btnClaimDaily');
  btn.disabled = claimedToday;
  rich(btn, claimedToday
    ? '✅ BUGÜNKÜ GİRİŞ ÖDÜLÜ ALINDI'
    : `🎁 GÜN ${curIdx + 1} ÖDÜLÜNÜ AL (+${fmt(today)} 🪙)`);
  btn.onclick = () => {
    if (dailyClaimed()) return;
    save.gold += today;
    save.dailyStreak = (save.dailyStreak || 0) + 1;
    save.lastDailyDate = todayStr();
    persist(true); renderDaily(); refreshLobby();
  };

  fillGrid('questGrid', QUEST_DEFS.map(q => {
    const cur = Math.min(q.target, save.quests[q.id] || 0);
    const claimed = !!save.questsClaimed[q.id];
    const ready = cur >= q.target && !claimed;
    const card = makeCard(`<h3>${q.name}</h3><p>${q.desc}</p>
      <div class="prog-track"><div class="prog-fill" style="width:${Math.round((cur / q.target) * 100)}%"></div></div>
      <div class="foot"><span>${cur}/${q.target} • 🪙 ${fmt(q.reward * scale)}</span>${claimed
        ? '<button class="btn-eq" disabled>✅ ALINDI</button>'
        : `<button class="btn-buy" ${ready ? '' : 'disabled'}>ÖDÜLÜ AL</button>`}</div>`);
    if (ready) {
      card.querySelector('button').onclick = () => {
        if (save.questsClaimed[q.id]) return;
        save.questsClaimed[q.id] = true;
        save.gold += q.reward * scale;
        persist(true); renderDaily(); refreshLobby();
      };
    }
    return card;
  }));
}

const STAGES_PER_TAB = 20;
let stageTab = 0;
function openStages() { stageTab = Math.floor((save.maxStage - 1) / STAGES_PER_TAB); renderStages(); }
function renderStages() {
  const tabs = [];
  for (let e = 0; e < MAX_STAGE / STAGES_PER_TAB; e++) {
    const b = document.createElement('button');
    b.className = 'tab' + (e === stageTab ? ' active' : '');
    b.textContent = `${e * STAGES_PER_TAB + 1}-${(e + 1) * STAGES_PER_TAB}`;
    b.onclick = () => { stageTab = e; renderStages(); };
    tabs.push(b);
  }
  fillGrid('stageTabs', tabs);

  const cells = [];
  for (let s = stageTab * STAGES_PER_TAB + 1; s <= (stageTab + 1) * STAGES_PER_TAB; s++) {
    const locked = s > save.maxStage, boss = ENEMIES.some(x => x.stage === s && x.ai === 'boss');
    const c = document.createElement('button');
    c.className = 'st-cell' + (locked ? ' locked' : '') + (s === save.maxStage ? ' current' : '') + (boss ? ' boss' : '');
    c.innerHTML = `${s}<div>${boss ? '👑 BOSS' : locked ? '🔒' : '⚔️'}</div>`;
    if (boss && !locked && !save.bossFirstCleared[s]) c.title = `İlk Kesim Ödülü: +${fmt(BOSS_FIRST_CLEAR[s])} altın`;
    c.disabled = locked;
    c.onclick = () => guardFight(() => startStage(s, true));
    cells.push(c);
  }
  fillGrid('stageGrid', cells);
}

function renderForge() {
  $('forgeGold').textContent = fmt(save.gold);
  fillGrid('forgeGrid', FORGE_ITEMS.map(it => {
    const lv = save.forge[it.key], max = lv >= it.max;
    const cost = forgeCost(it, lv);
    const card = makeCard(`<h3>${it.name} (Sv.${lv}/${it.max})</h3><p>${it.desc}</p>
      <p class="val">Mevcut: ${it.val(lv)}</p>
      <div class="foot"><span>🪙 ${max ? 'MAX' : fmt(cost)}</span><button class="btn-buy" ${max || save.gold < cost ? 'disabled' : ''}>YÜKSELT</button></div>`);
    card.querySelector('button').onclick = () => {
      if (max || save.gold < cost) return;
      guardBuy(() => {
        if (save.gold < cost || save.forge[it.key] !== lv) return; // pencere açıkken kayıt değişmiş olabilir
        save.gold -= cost;
        save.forge[it.key] = lv + 1;
        persist(true); renderForge(); refreshLobby();
      });
    };
    return card;
  }));
}

function renderRunes() {
  $('runeGold').textContent = fmt(save.gold);
  fillGrid('runeGrid', RUNES.map(r => {
    const own = save.runes.includes(r.id);
    const card = makeCard(`<h3>${r.name}</h3><p>${r.desc}</p>
      <div class="foot"><span>🪙 ${fmt(r.price)}</span>${own
        ? '<button class="btn-eq" disabled>✓ AKTİF</button>'
        : `<button class="btn-buy" ${save.gold < r.price ? 'disabled' : ''}>AÇ</button>`}</div>`);
    if (!own) {
      card.querySelector('button').onclick = () => {
        if (save.gold < r.price) return;
        guardBuy(() => {
          if (save.gold < r.price || save.runes.includes(r.id)) return;
          save.gold -= r.price;
          save.runes.push(r.id);
          persist(true); renderRunes(); refreshLobby();
        });
      };
    }
    return card;
  }));
}

function spacedGrid(cards) {
  const grid = document.createElement('div');
  grid.className = 'grid spaced-grid';
  grid.append(...cards);
  return grid;
}
/* Ustalık ekranında kaçırılmış seçimi yaptıran kart. */
function makePickCard(title, desc, pick) {
  const card = makeCard(`<h3>${title}</h3><p>${desc}</p>
    <div class="foot"><span>Kalıcı seçim</span><button class="btn-buy">SEÇ</button></div>`);
  card.querySelector('button').onclick = () => {
    pick(); renderMastery(); refreshLobby();
    guardTaps(); // ekran kayar: çift dokunuş altta kalan başka bir seçimi de yapmasın
  };
  return card;
}
function renderMastery() {
  const u = ULTS.find(x => x.id === save.ultId), ultPending = isUltPending();
  const ult = makeCard(`<h3>⚡ ${ULT_STAGE}. Bölüm Efsanevi Ultisi</h3><p>${
    u ? `<b>${u.name}</b> — ${u.desc} (${u.cd} sn)`
      : ultPending ? '<b class="pick-note">🎁 Ulti seçim hakkın var!</b> Aşağıdan birini seç:'
        : `${ULT_STAGE}. bölümü geçince ${ULTS.map(x => x.name).join(', ')} arasından seçilir. Seçmeden çıkarsan daha sonra buradan seçebilirsin.`}</p>`);
  const ultPicks = ultPending
    ? [spacedGrid(ULTS.map(x => makePickCard(x.name, `${x.desc} (${x.cd} sn)`, () => pickUlt(x.id))))]
    : [];

  const pending = pendingMasteries(), choices = pending > 0 ? masteryChoices() : [];
  const slots = MASTERY_MILESTONES.length, taken = save.masteries.length;
  const how = makeCard(`<h3>🌟 Kalıcı ustalıklar (${taken}/${slots} hak • ${MASTERY_POOL.length} seçenek)</h3><p>${pending > 0
    ? `<b class="pick-note">🎁 ${pending} ustalık seçim hakkın var!</b> Aşağıdaki SEÇ düğmelerinden birine bas.`
    : `${MASTERY_MILESTONES.join(', ')}. bölümleri geçince her seferinde 1 ustalık seçersin. Seçmeden çıkarsan daha sonra buradan seçebilirsin.`}</p>
    <p>Yapını değiştirmek istersen ustalıklarını ücretsiz sıfırlayıp haklarını yeniden dağıtabilirsin; ultin değişmez.</p>
    <div class="foot left"><button class="btn-back" id="btnResetMastery" type="button" ${taken ? '' : 'disabled'}>↩️ Ustalıkları Sıfırla</button></div>`, 'spaced');
  how.querySelector('button').onclick = askResetMasteries;
  const grid = spacedGrid(MASTERY_POOL.map(m => {
    if (choices.includes(m)) return makePickCard(m.name, m.desc, () => pickMastery(m.id));
    const has = save.masteries.includes(m.id);
    return makeCard(`<h3>${m.name} ${has ? '✅' : '🔒'}</h3><p>${m.desc}</p>`, has ? '' : 'dimmed');
  }));
  fillGrid('masteryBox', [ult, ...ultPicks, how, grid]);
}

async function askResetMasteries() {
  const n = save.masteries.length, run = readRun();
  if (!n || !await ask({
    title: '↩️ Ustalıklar Sıfırlansın mı?',
    body: `Seçtiğin ${n} ustalık kaldırılır ve haklarını yeniden dağıtırsın. Ücretsizdir; ultin, altının ve bölümün değişmez.`
      + (run ? ` Kayıtlı koşun (${runLabel(run)}) da sona erer.` : ''),
    yes: 'Sıfırla'
  })) return;
  clearRun();
  resetMasteries();
  renderMastery(); refreshLobby(); guardTaps();
}

function renderMirror() {
  const first = MIRROR_LEVELS[0], last = MIRROR_LEVELS[MIRROR_LEVELS.length - 1];
  const pct = v => `%${Math.round(v * 100)}`;
  $('mirrorIntro').innerHTML = withIcons(
    `${first}, ${MIRROR_LEVELS[1]}, ${MIRROR_LEVELS[2]}… ${last}. bölümleri <b>ilk kez tamamladığında</b> kılıç ve zırh seviyen kaydedilir; aynanın canı ve hasarı bu kayıttan gelir (güncel gücünün en az ${pct(MIRROR_AI.floor)}'ı). `
    + `${first + MIRROR_UNLOCK_OFFSET}. bölüme ulaşınca ${first}. bölüm hâlinle başlar, her +10 bölümde ${MIRROR_TIERS.length} zorluk kademeli yeni bir düello açılır. `
    + `Son düello, güncel hâlinin kopyası olan ${TRUE_MIRROR.level}. bölüm <b>Gerçek Ayna</b>'dır. <b>${PVP_UNLOCK_TEXT}</b>`
    + `<br><br>🪞 <b>Rakibin:</b> O an kuşandığın kostümün gölgesiyle ve onun zayıflatılmış yeteneğiyle dövüşür. Mesafesini ayarlar, çevrende döner, kombo yapar; ileri kademelerde ATIL, DÖN ve ultini de kullanır. `
    + `🔬 <b>Savaş DNA'na uyar:</b> Çok atılıyorsan peşinden atılır, çok dönüyorsan DÖN hazırken uzak durur, hep saldırıyorsan daha sık kaçıp döner.`
    + `<br>⚔️ <b>Kılıç Çarpışması:</b> Kırmızı dilimin kenarı beyazlayınca vur; ikiniz de hasar almazsınız, ayna sersemler. 🔥 Yanarsan ATIL söndürür. `
    + `Düelloda Zaman Dondurma aynayı en çok ${DUEL.freeze} sn durdurur, Kıyamet Meteoru ${METEOR.mirrorDmg} kat vurur, Kan Kılıcı ${pct(DUEL.lifesteal)} işler; Kararlılık, Son Nefes, Demir İrade'nin hasar azaltması (kalkanı durur), Gölge Adımı'nın sakladığı an ve Hiçlik'in can yenilemesi işlemez. `
    + `Aynanın Zaman Çarpıtma'sı yakalarsa hem vurur hem yavaşlatır: ATIL ile alanından çık.`);

  const stats = snap => snap ? `<p class="val small">Kayıtlı güç: ⚔️ Sv.${snap.dmgLv} • 🛡️ Sv.${snap.hpLv}</p>` : '';

  const cards = MIRROR_LEVELS.map(lv => {
    const unlocked = save.maxStage >= lv + MIRROR_UNLOCK_OFFSET;
    const rows = MIRROR_TIERS.map((name, idx) => {
      const done = !!save.mirrorCleared[mirrorKey(lv, idx)];
      const open = unlocked && (idx === 0 || !!save.mirrorCleared[mirrorKey(lv, idx - 1)]);
      return `<button class="m-btn tier-btn" ${open ? '' : 'disabled'}>${name} ${done ? '✅' : `(+${fmt(mirrorReward(lv, idx))}🪙)${open ? '' : ' 🔒'}`}</button>`;
    }).join('');
    const card = makeCard(`<h3>🪞 ${lv}. Bölüm Hâlin</h3>
      <p>${unlocked ? `Açık — kademeli ${MIRROR_TIERS.length} zorluk` : `${lv + MIRROR_UNLOCK_OFFSET}. bölümde açılır`}</p>${stats(mirrorSnapshot(lv))}${rows}`);
    card.querySelectorAll('button').forEach((btn, idx) => { btn.onclick = () => guardFight(() => startMirror(lv, idx)); });
    return card;
  });

  const { level, tier } = TRUE_MIRROR;
  const open = save.maxStage >= level, done = !!save.mirrorCleared[mirrorKey(level, tier)];
  const card = makeCard(`<h3>🌌 ${level}. Bölüm: Gerçek Ayna ${done ? '✅' : ''}</h3>
    <p>${open ? 'Tek kademe, en zorlu rakip! Güncel gücünü, kuşandığın kostümün gölgesini ve kendi ultini taşır; dövüşünü Savaş DNA\'na göre ayarlar.' : `${level}. bölümde açılır.`}</p>
    ${open ? stats(mirrorSnapshot(level)) : ''}
    <p>${save.pvpUnlocked ? '✅ Online PvP kilidi açıldı.' : `🔒 ${PVP_UNLOCK_TEXT}`}</p>
    <button class="btn-play" ${open ? '' : 'disabled'}>🪞 GERÇEK AYNA İLE SAVAŞ${done ? '' : ` (+${fmt(mirrorReward(level, tier))}🪙)`}</button>`);
  card.querySelector('button').onclick = () => guardFight(() => startMirror(level, tier));
  fillGrid('mirrorGrid', [...cards, card]);
}

function renderShop() {
  fillGrid('shopGrid', SHOP_PACKS.map(p => makeCard(`<span class="disc-badge">${p.badge}</span><h3>💎 ${p.name}</h3>
    <p class="val">+${fmt(p.gold)} Altın</p>
    <div class="foot"><span><span class="old-price">${p.old}</span><b>${p.price}</b></span><button class="btn-buy" disabled>VİTRİN</button></div>`)));
}

function renderGuide() {
  fillGrid('guideGrid', [
    ...ENEMIES_BY_STAGE.map(e => save.maxStage >= e.stage
      ? makeCard(`<h3>👹 ${e.name}</h3><p>Bölüm ${e.stage}${e.ai === 'boss' ? '' : '+'} • Taban Can ${e.hp} • Taban Hasar ${e.dmg}</p><p class="val small">${styleOf(e)}</p>${
        BOSS_FIRST_CLEAR[e.stage] && e.ai === 'boss' ? `<p class="small">👑 İlk Kesim Ödülü: ${save.bossFirstCleared[e.stage] ? 'alındı ✅' : `+${fmt(BOSS_FIRST_CLEAR[e.stage])} 🪙`}</p>` : ''}`)
      : makeCard(`<h3>👹 ??? (Bölüm ${e.stage})</h3><p>Henüz keşfedilmedi.</p>`)),
    ...TRAPS.map(t => makeCard(`<h3 style="color:${t.col}">⚠️ ${t.name}</h3><p>${t.desc}</p><p class="val small">Bölüm ${t.stage}-${trapLastStage(t)} • Her ${t.cd} sn</p>`))
  ]);
}

/* ==================== GRAFİK KALİTESİ ==================== */
const GFX_NAME = { low: 'Düşük', med: 'Orta', high: 'Yüksek' };
const GFX_NOTE = {
  low: 'Ultra akıcı: ışımalar, toz, meşaleler, aura ve kılıç izi süsleri kapalı; yetenekler tek net etki halkasıyla gösterilir. Saldırı uyarıları, mermiler ve can çubukları aynen kalır.',
  med: 'Dengeli: yetenek efektleri, kıvılcımlar ve kılıç izleri açık; ortam ışımaları, toz ve çözünürlük kısılır. Cihaz daha az ısınır.',
  high: 'Tam kalite: bütün efektler, ışımalar, yansımalar ve en yüksek keskinlik açık.'
};
function renderQuality() {
  const level = gfxLevel();
  document.body.dataset.gfx = level; // ağır CSS süsleri de seviyeye uyar
  for (const b of $('gfxRow').children) {
    const on = b.dataset.gfx === level;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  }
  $('gfxNote').textContent = GFX_NOTE[level];
  $('setGuard').checked = guardOn();
  $('gfxNow').hidden = guardSteps() === 0;
  $('gfxNow').textContent = `🛡️ Koruma şu an devrede: savaş geçici olarak ${GFX_NAME[gfxProfile().id]} efektlerle çiziliyor.`;
}
/* Ayar yalnızca bu cihazındır: oyun kaydına ve buluta yazılmaz. */
function changeQuality(apply) { apply(); resize(); renderQuality(); }

function renderSettings() {
  $('setShake').checked = save.shakeOn;
  $('setHaptic').checked = canVibrate && save.hapticOn;
  $('setHaptic').disabled = !canVibrate;
  $('hapticNote').hidden = canVibrate;
  renderQuality();
  $('storageStatus').innerHTML =
    `LocalStorage: <b>${storageDiag.ls ? '✅ Aktif' : '⚠️ Kapalı'}</b><br>`
    + `IndexedDB: <b>${storageDiag.idb === null ? '⏳ Açılıyor' : storageDiag.idb ? '✅ Aktif' : '⚠️ Kapalı'}</b><br>`
    + `En Yüksek Bölüm: <b>${save.maxStage}</b> • Altın: <b>${fmt(save.gold)}</b>`;
  const undo = readBackup();
  $('undoRow').hidden = !undo;
  if (undo) {
    rich($('undoNote'), `Önceki kaydın: Bölüm ${undo.save.maxStage} • ${fmt(undo.save.gold)} 🪙`
      + (undo.at ? ` (${new Date(undo.at).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })} yedeği)` : ''));
  }
}

const SCREEN_RENDERERS = {
  scrDaily: renderDaily, scrStages: openStages, scrForge: renderForge, scrRunes: renderRunes,
  scrSkins: openWardrobe, scrIntro: renderEncounter, scrMastery: renderMastery, scrMirror: renderMirror, scrShop: renderShop,
  scrGuide: renderGuide, scrSettings: renderSettings, scrAccount: renderAccount, scrAdmin: renderAdmin
};

function openScreen(id) { SCREEN_RENDERERS[id]?.(); showScreen(id); }

/* ==================== GÜNCELLEME ==================== */
const UPDATE_TEXT = {
  current: `✅ Oyun güncel (v${APP_VERSION})`,
  offline: '📴 İnternet bağlantısı yok, güncelleme kontrol edilemedi',
  unreachable: '⚠️ Sunucuya ulaşılamadı, güncelleme kontrol edilemedi. Biraz sonra tekrar dene.',
  failed: '⚠️ Yeni sürüm indirilemedi. Biraz sonra tekrar dene.',
  unsupported: `Bu tarayıcıda oyun her açılışta internetten yüklenir; sayfayı yenilemen yeterli (v${APP_VERSION})`,
  ready: '✨ Yeni sürüm hazır. İlerlemen aynen kalır.',
  applying: '🚀 Yeni sürüm hazır! Oyun yenileniyor, ilerlemen aynen kalır…',
  stuck: '⚠️ Güncelleme uygulanamadı. Oyunu tamamen kapatıp yeniden aç.'
};
const UPDATE_NOTICE_MS = 1100; // yenilenmeden önce mesaj okunabilsin
let updateBusy = false;
function updateMessage(key) {
  $('updateStatus').textContent = UPDATE_TEXT[key];
  showToast(UPDATE_TEXT[key]);
}
function refreshUpdateNotice() {
  const ready = isUpdateReady();
  $('dotUpdate').classList.toggle('on', ready);
  $('btnUpdateReady').hidden = !ready;
  if (updateBusy) return;
  $('btnCheckUpdate').textContent = ready ? '✨ Yeni Sürüm Hazır • Şimdi Güncelle' : '🔄 Güncellemeleri Kontrol Et';
  if (ready) $('updateStatus').textContent = UPDATE_TEXT.ready;
}
/* Ayarlar'daki düğme ve lobideki bildirim aynı işi yapar: gerekirse denetler, yeni sürüm varsa kurar. */
async function runUpdate() {
  if (updateBusy) return;
  const screen = activeScreenId();
  updateBusy = true;
  $('btnCheckUpdate').disabled = $('btnUpdateReady').disabled = true;
  if (!isUpdateReady()) $('btnCheckUpdate').textContent = '⏳ Kontrol ediliyor…';
  const state = await checkForUpdate();
  /* İndirme sürerken oyuncu başka ekrana veya savaşa geçtiyse oyunu altından çekme: bildirim noktası kalır. */
  const here = () => activeScreenId() === screen;
  /* Sayfa yenilenince yarım kalan savaş kaybolur; Ayarlar savaş içinden açıldıysa önce sor. */
  if (state === 'ready' && here() && (game.mode === 'lobby'
    || confirm('Yeni sürüm hazır. Güncellersen devam eden savaşın yarıda kalır; altının ve koşu kartların saklanır. Şimdi güncellensin mi?'))) {
    updateMessage('applying');
    await new Promise(r => setTimeout(r, UPDATE_NOTICE_MS));
    if (here()) {
      if (await applyUpdate()) return; // sayfa yenileniyor
      updateMessage('stuck');
    }
  } else if (!isActive()) updateMessage(state);
  updateBusy = false;
  $('btnCheckUpdate').disabled = $('btnUpdateReady').disabled = false;
  refreshUpdateNotice();
}

/* ==================== AYARLAR ==================== */
/* Ayarlar her yerden açılabilir; "Geri Dön" açıldığı yere döner:
 * 'battle' → savaşa devam, ekran kimliği → o ekran, null → lobi. */
let settingsReturn = null;
function openSettings() {
  if (game.adRunning) return;
  /* Panel üstte açıkken ⚙️: önce panel kapanır. İkisi birbirine dönerse Ayarlar'ın asıl dönüş yeri kaybolurdu. */
  if (activeScreenId() === 'scrAdmin') closePanel();
  if (activeScreenId() === 'scrSettings') return;
  if (isActive()) { settingsReturn = 'battle'; pauseForMenu(); }
  else settingsReturn = activeScreenId() === 'scrLobby' ? null : activeScreenId();
  renderSettings();
  showScreen('scrSettings');
}
function closeSettings() {
  const target = settingsReturn;
  settingsReturn = null;
  if (target === 'battle') resumeBattle();
  else if (target) openScreen(target);
  else goToLobby();
}
/* Kayıt oyuncunun isteği dışında değiştiyse (IndexedDB, başka sekme) veya gün döndüyse açık ekranı tazeler. */
function refreshOpenScreen() {
  refreshLobby();
  const id = activeScreenId();
  if (id === 'scrStages') renderStages(); // openStages seçili sekmeyi değiştirirdi
  else if (id === 'scrSkins') renderWardrobe(); // vitrindeki seçim kalsın
  else SCREEN_RENDERERS[id]?.();
}
/* Kayıt sıfırlandı, yüklendi veya buluttan geldi: yarım kalan savaş artık geçersiz, lobiye dönülür. */
function afterSaveReplaced() {
  closeAsk(false);
  leaveBattle(); endCamp();
  settingsReturn = null;
  restoreDevice(); // Sandbox'ta denenen grafik ayarı da geri döner
  resize(); resumeAudio(); refreshLobby(); renderSettings();
}

function toggleFullscreen() {
  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (!enter) { showToast('📲 Tam ekran için: Paylaş → Ana Ekrana Ekle'); return; }
  const inFull = document.fullscreenElement || document.webkitFullscreenElement;
  Promise.resolve(inFull ? exit.call(document) : enter.call(root)).catch(() => {});
}

/* Sandbox açıkken gerçek kaydı değiştiren veya deneme kaydını dışarı çıkaran işlemler kapalıdır. */
function blockedBySandbox() {
  if (isSandbox()) showToast('⚗️ Önce Sandbox\'tan çıkıp gerçek kaydına dön.');
  return isSandbox();
}

/* ==================== KAYIT DEĞİŞTİRME ==================== */
/* Kodu yükleme, sıfırlama ve geri alma aynı yoldan geçer: sor, eskisini yedekle, değiştir. */
function factCard(title, s) {
  const card = document.createElement('div'), h = document.createElement('h4');
  card.className = 'conflict-card';
  card.innerHTML = saveFacts(s);
  h.textContent = title;
  card.prepend(h);
  return card;
}
async function replaceAfterAsk(question, change, message) {
  if (!await ask(question)) return;
  /* Yedek yazılamadıysa (depolama kapalı veya dolu) geri dönüş yoktur: oyuncu bilerek sürdürür. */
  if (!backupSave() && !await ask({
    title: '⚠️ Yedek Alınamadı', body: 'Cihazın deposu kapalı veya dolu. Sürdürürsen şu anki kaydın geri getirilemez.', yes: 'Yine de Sürdür'
  })) return;
  change();
  afterSaveReplaced();
  showToast(message);
}
const cloudNote = () => (cloudInfo().signedIn ? ' Buluttaki kaydın da değişir.' : '');
const UNDO_NOTE = ' Şu anki kaydın bu cihazda yedeklenir; Ayarlar’daki “Son İşlemi Geri Al” ile dönebilirsin.';

function importCode() {
  if (blockedBySandbox()) return;
  const raw = $('saveCodeBox').value.trim();
  if (!raw) { showToast('Önce kayıt kodunu kutuya yapıştır.'); return; }
  let next;
  try { next = readSaveCode(raw); } catch { showToast('❌ Geçersiz kayıt kodu!'); return; }
  replaceAfterAsk({
    title: '📥 Koddaki Kayıt Yüklensin mi?', body: `Koddaki kayıt şu anki ilerlemenin yerine geçer.${cloudNote()}${UNDO_NOTE}`, yes: 'Kodu Yükle',
    pair: [factCard('📱 Şu Anki Kayıt', save), factCard('🔑 Koddaki Kayıt', next)]
  }, () => loadSave(next), '✅ Kayıt başarıyla geri yüklendi!');
}
function resetAll() {
  if (blockedBySandbox()) return;
  replaceAfterAsk({ title: '🗑️ İlerleme Sıfırlansın mı?', body: `Tüm ilerlemen baştan başlar.${cloudNote()}${UNDO_NOTE}`, yes: 'Sıfırla' },
    resetSave, '🗑️ İlerleme sıfırlandı.');
}
function undoLast() {
  if (blockedBySandbox()) return;
  const old = readBackup();
  if (!old) { renderSettings(); return; }
  replaceAfterAsk({
    title: '↩️ Son İşlem Geri Alınsın mı?', body: `Önceki kaydın geri gelir.${cloudNote()} Şu anki kaydın onun yerine yedeklenir.`, yes: 'Geri Al',
    pair: [factCard('📱 Şu Anki Kayıt', save), factCard('↩️ Önceki Kayıt', old.save)]
  }, () => loadSave(old.save), '↩️ Önceki kaydın geri geldi.');
}

/* ==================== BUTON BAĞLANTILARI ==================== */
function wireButtons() {
  $('btnPlay').onclick = () => guardFight(() => startStage(save.maxStage, true));
  $('btnResume').onclick = () => { if (!resumeRun()) refreshLobby(); };
  $('btnSettingsTop').onclick = openSettings;
  $('btnSettingsBack').onclick = closeSettings;

  document.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => {
      settingsReturn = null;
      SCREEN_RENDERERS[b.dataset.open]();
      showScreen(b.dataset.open);
    };
  });
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = goBack; });

  $('btnPvp').onclick = () => showToast(save.pvpUnlocked
    ? '⚔️ Online PvP sunucu entegrasyonu sonraki sürümde aktif olacak!'
    : `🔒 ${PVP_UNLOCK_TEXT}`);

  $('btnUpgLobby').onclick = () => leaveRun(goToLobby);
  $('btnEndLobby').onclick = () => leaveRun(goToLobby);
  $('btnRetry').onclick = retry;
  $('btnEndForge').onclick = () => leaveRun(() => { leaveBattle(); refreshLobby(); renderForge(); showScreen('scrForge'); });
  $('btnAskYes').onclick = () => closeAsk(true);
  $('btnAskNo').onclick = () => closeAsk(false);

  $('btnAdRevive').onclick = () => {
    if (game.rankedMode || game.revivedThisStage || adsLeft('revive') < 1) return;
    runAdPreview('Canlanma ödülü hazırlanıyor (%65 Can + Kısa Dokunulmazlık)...', revive);
  };
  $('btnAdDoubleGold').onclick = () => {
    if (game.rankedMode || game.doubledThisClear || adsLeft('double') < 1) return;
    runAdPreview(`+${game.lastClearBonus} 🪙 ekstra altın ödülü hazırlanıyor...`, () => {
      doubleClearGold();
      refreshAdDouble();
      rich($('upgSub'), `Toplam Altın: +${game.earnedGold} 🪙 (bölüm bonusu 2x, kaydedildi). Seçimini yap:`);
    });
  };

  document.querySelectorAll('#gfxRow .seg-btn').forEach(b => {
    b.onclick = () => changeQuality(() => setGfx(b.dataset.gfx));
  });
  $('setGuard').onchange = e => changeQuality(() => setGuard(e.target.checked));
  $('setShake').onchange = e => { save.shakeOn = e.target.checked; persist(true); refreshTools(); };
  $('setHaptic').onchange = e => { save.hapticOn = e.target.checked; persist(true); refreshTools(); buzz(30); };
  $('btnIntroStart').onclick = beginBattle;
  $('btnForceSave').onclick = () => { persist(true); renderSettings(); };
  $('btnResetSave').onclick = resetAll;
  $('btnUndoSave').onclick = undoLast;
  $('btnExportSave').onclick = () => {
    if (blockedBySandbox()) return;
    const box = $('saveCodeBox');
    box.value = exportSaveCode();
    box.select();
    const copied = navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject();
    copied.then(
      () => showToast('📤 Kayıt kodu oluşturuldu ve kopyalandı!'),
      () => showToast('📤 Kod oluşturuldu — kutudan kopyala.')
    );
  };
  $('btnImportSave').onclick = importCode;

  $('btnCheckUpdate').onclick = runUpdate;
  $('btnUpdateReady').onclick = runUpdate;

  /* Sayfa değişince yarım kalan savaş kaybolur; Ayarlar savaş içinden açıldıysa önce sor. */
  document.querySelectorAll('#scrSettings .legal-links a').forEach(a => {
    a.onclick = () => game.mode === 'lobby' || confirm('Bu sayfaya geçersen devam eden savaşın yarıda kalır; altının ve koşu kartların saklanır. Yine de açılsın mı?');
  });

  $('btnMusic').onclick = () => { save.musicOn = !save.musicOn; ensureAudio(); persist(false); refreshLobby(); };
  $('btnSfx').onclick = () => { save.sfxOn = !save.sfxOn; ensureAudio(); persist(false); refreshLobby(); };
  $('btnShake').onclick = () => {
    save.shakeOn = save.hapticOn = !feelOn();
    persist(false); refreshTools(); buzz(30);
    if (activeScreenId() === 'scrSettings') renderSettings();
  };
  $('btnFull').onclick = toggleFullscreen;
}

/* ==================== UYGULAMA YAŞAM DÖNGÜSÜ ==================== */
function wireLifecycle() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseBattle();   // aktif savaş varsa 'paused' moduna geçer
      suspendAudio();
      persist(false);
      flushCloudSave();
    } else {
      adoptNewerLocalSave();
      refreshOpenScreen();
      resumeAudio();
      cloudResumed();
      checkQuietly();
    }
  });
  /* Oyun iki pencerede yan yana açıksa diğerinin kaydını anında devral. */
  window.addEventListener('storage', e => {
    if (e.key === DEVICE_KEY) { changeQuality(rereadDevice); return; }
    if (adoptNewerLocalSave()) { refreshOpenScreen(); resumeAudio(); }
  });
  window.addEventListener('pagehide', () => { persist(false); if (isActive()) checkpoint(); flushCloudSave(); });
  window.addEventListener('resize', resize);
  /* Reklam önizlemesi tüm ekranı kaplar; arkadaki düğmeler klavyeyle de çalışmasın. */
  window.addEventListener('click', e => {
    if (game.adRunning || performance.now() < tapGuardUntil) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: true });
  /* Onay penceresi açıkken klavye ondan çıkmaz: Esc vazgeçer (arkadaki savaşı başlatmaz), Tab iki düğme arasında gezer. */
  window.addEventListener('keydown', e => {
    if (!settleAsk || (e.code !== 'Escape' && e.code !== 'Tab')) return;
    e.preventDefault(); e.stopPropagation();
    if (e.code === 'Escape') { if (!e.repeat) closeAsk(false); }
    else $(document.activeElement === $('btnAskNo') ? 'btnAskYes' : 'btnAskNo').focus();
  }, { capture: true });
  /* Tanıtım kartında Boşluk/Enter savaşı başlatır. Basılı tutulan saldırı tuşu kartı okunmadan kapatmasın. */
  window.addEventListener('keydown', e => {
    if (current !== 'scrIntro' || game.adRunning || (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter')) return;
    if (document.activeElement?.closest('#topRightTools')) return; // odaktaki araç düğmesi kendi işini yapsın
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat && performance.now() >= tapGuardUntil) { ensureAudio(); beginBattle(); }
  }, { capture: true });
  /* Sesin tek açılış noktası. iOS sesi yalnızca kullanıcı hareketinde (touchend/click) açar. */
  for (const type of ['touchend', 'click']) {
    document.addEventListener(type, ensureAudio, { capture: true, passive: true });
  }
}

/* ==================== BAŞLANGIÇ ==================== */
function start() {
  for (const node of document.querySelectorAll('[data-ico]')) node.outerHTML = ICON[node.dataset.ico]; // sabit sayfadaki simgeler
  bindUi({
    showBattle, hideBattle, showStageClear, showEnd, showIntro,
    showLobby() { endCamp(); showScreen('scrLobby'); refreshLobby(); refreshAdmin(); requestCloudSave(); refreshServerDay(); },
    ftueDone() { setDisplay('ftueBanner', 'none'); },
    frame: updateHud, idle: idleFrame
  });
  setSaveNotifier(showToast);
  setSafePointListener(requestCloudSave);
  bindCloud({
    onChange() { refreshAccount(); refreshAdmin(); },
    onAdopted() {
      const inRun = game.mode !== 'lobby';
      afterSaveReplaced();
      if (inRun) goToLobby(); else refreshOpenScreen();
      showToast('☁️ Buluttaki kaydın yüklendi');
    },
    onOutdated() { showToast(`🚀 ${OUTDATED_TEXT}`); checkQuietly(); },
    onSaveError(text) { showToast(`⚠️ ${text}`); },
    onServerDay() { refreshLobby(); if (activeScreenId() === 'scrDaily') renderDaily(); }
  });
  initAccount({ showScreen, activeScreenId, showToast });
  initAdmin({ showScreen, openScreen, activeScreenId, showToast, refreshLobby, afterSaveReplaced, guardTaps });
  initWardrobe({ showToast, refreshLobby, guardBuy });
  initUpdate(refreshUpdateNotice);
  /* Seviye oyuncudan habersiz düşmez: ilk seferinde haber verilir, Ayarlar'da da görünür. */
  let told = false;
  bindGuard(steps => { if (steps > 0 && !told) { told = true; showToast(`🛡️ Otomatik koruma: efektler geçici olarak ${GFX_NAME[gfxProfile().id]}`); } });
  renderQuality();
  resize();
  renderStaticCounts();
  wireButtons();
  wireLifecycle();
  initInput();
  refreshLobby();
  startLoop();
  /* Bulut, yerel kayıt kesinleşince arka planda bağlanır; oyun onu beklemez. IndexedDB takılırsa 3 sn sonra yine başlar. */
  Promise.race([hydrateFromIDB(refreshOpenScreen), new Promise(r => setTimeout(r, 3000))]).then(startCloud);
}

/* v6'nın service worker'ı sayfayı verip kodu yeni sürüme bıraktıysa düğmeler eksiktir: bir kez yenilemek düzeltir.
 * (Sonraki sürümlerde aynı işi index.html'deki denetim yapar.) */
if ($('btnCheckUpdate') || window.history.state?.reloaded) start();
else { window.history.replaceState({ ...window.history.state, reloaded: true }, ''); window.location.reload(); }
