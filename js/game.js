/* ============================================================================
 * game.js — Oyun döngüsü, dövüş, yapay zekâ, tuzaklar, bölüm akışı ve
 * klavye/fare/dokunmatik kontroller.
 * ui.js'i import ETMEZ (döngüsel bağımlılık olmasın diye); arayüz, bindUi() ile
 * kendi geri çağrılarını kaydeder.
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, MAX_STAGE, WAVES_PER_STAGE, ENEMIES, SKINS, ULTS, CRIT_ARC, AI_TUNING, BOSS_RAGE, LIFESTEAL, METEOR,
  MASTERY_MILESTONES, ULT_STAGE, MIRROR_LEVELS, TRUE_MIRROR, SPIN_RADIUS, SPIN_DMG, PULL_GUARD, SLOW_FACTOR, FREEZE_TIME,
  FREEZE_ATK_SPEED, SPARE_GOLD_RATIO, FORGE_STOPS, TRAPS, MIRROR_TIERS, WARP, CLASH, DUEL,
  BOSS_FIRST_CLEAR, EXECUTE, COMBO_FURY, WIND_GUARD, LAST_BREATH,
  bossHpScale, bossKit,
  dashTuning, enemyDmgScale, enemyHpScale, enemySpdScale, isEnraged, lungeLength, mirrorKey, mirrorReward, slamRadius, slamWindup, trapsAt
} from './data.js';
import {
  save, persist, persistThrottled, ensureDailyReset, game, player, camera, embers, isActive,
  pendingMasteries, masteryChoices, pickMastery, isUltPending, pickUlt,
  freshRunBuffs, openRunCards, applyRunCard, runCardCount, skin, skinLevel, ult, cdr, maxHp, dmg, spd, critChance, goldMult, waveShield, isSandbox, cheat,
  hurtMult, noteLoss, noteWin, undoLoss, resolveText, saveRun, clearRun, readRun, useAd
} from './state.js';
import { gfxProfile, guardPace, settlePace } from './quality.js';
import { introsFor } from './intros.js';
import { spawnHazards, stepHazard } from './hazards.js';
import { makeBolt, burst, ring, impact, dashTrail, dashStart, shatter, clashFx, P } from './fx.js';
import { STRIKE, enemyShards, enemySprite } from './draw-enemy.js';
import { shotLook } from './draw-hazard.js';
import {
  bindPassives, finisherMult, sureCrit, onSwordHit, onSwing, onDashStart, onDashMove, onDashEnd, dashRest, steerBlade, bladePassed, burnWeak,
  tickBurn, updatePassives, onKill, killGoldMult, resetPassives
} from './passives.js';
import { bindMirror, createMirror, meetSwing, stepMirror } from './mirror.js';
import { ensureAudio, tone, buzz, hitSound, procSound, clashSound, mirrorSound } from './audio.js';
import { canvas, inView, render, resize, resetCanvas } from './renderer.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampX = (x, pad = 66) => clamp(x, pad, ARENA_W - pad);
const clampY = (y, pad = 66) => clamp(y, pad, ARENA_H - pad);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* a ile b arası r'den kısa mı? Karekök almadan: kalabalıkta kare başına yüzlerce kez sorulur. */
const within = (a, b, r) => { const x = a.x - b.x, y = a.y - b.y; return x * x + y * y < r * r; };

/* ==================== ARAYÜZ KANCALARI ==================== */
const ui = {
  showBattle() {},      // HUD + kontroller görünür, ekranlar gizli
  hideBattle() {},      // HUD + kontroller gizli
  showLobby() {},
  showStageClear() {},
  showEnd() {},         // { title, desc, isPause, canRevive, next }; next: aynanın sonraki kademesi
  showIntro() {},       // ilk kez karşılaşılan rakip, boss ve tuzaklar
  ftueDone() {},
  frame() {},           // savaşta her karede (HUD güncellemesi)
  idle() {}             // savaş dışında her karede (mağaza ve tanıtım sahneleri); saniye alır
};
export function bindUi(handlers) { Object.assign(ui, handlers); }

/* ==================== KONTROLLER ==================== */
const keys = {};
const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
const JOY_RADIUS = 44;
const joyZone = document.getElementById('joyZone');
const joyBase = document.getElementById('joyBase');
const joyKnob = document.getElementById('joyKnob');

function releaseJoystick() {
  joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
  joyBase.style.display = 'none';
}
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
/* all: yürüme tuşları da bırakılmış sayılır. Yalnızca keyup'ı kaçırdığımız durumlarda (pencere odağı gitti) kullanılır. */
function releaseKeys(all) { for (const k in keys) if (all || !MOVE_KEYS.has(k)) keys[k] = false; }
function releaseAttacks() { releaseKeys(false); attackHolds.clear(); attackBuffer = 0; }
/* Ekran değişirken: hâlâ basılı olan yürüme tuşu korunur, oyuncu dönünce yeniden basmak zorunda kalmaz. */
function clearInputs() { releaseAttacks(); releaseJoystick(); }

/* VUR'a basan parmaklar (pointerId) ve 'mouse'. Biri basılıyken kombo sürer; Boşluk için keys.Space yeter. */
const attackHolds = new Set();
/* Bekleme bitmeden gelen basış yutulmaz: bu süre içinde sıra gelirse kendiliğinden vurulur. */
const ATTACK_BUFFER = 0.12;
let attackBuffer = 0;
let pointer = 'mouse'; // son dokunuşun türü: Kılıç Çarpışması parmağın gecikmesine pay bırakır
function pressAttack(touch = pointer !== 'mouse') {
  player.touch = touch;
  if (isActive() && player.atkTimer > 0) attackBuffer = ATTACK_BUFFER; else doAttack();
}
/* Saldırı beklemesi dolduğu karede çalışır. */
function repeatAttack(real) {
  if (player.atkTimer <= 0 && (attackBuffer > 0 || attackHolds.size > 0 || keys.Space)) { const held = attackBuffer <= 0; attackBuffer = 0; doAttack(held); }
  else if (attackBuffer > 0) attackBuffer -= real;
}

/* Her basış tam bir kez çalışır (basılı tutup bırakmak ikinci kez tetiklemez); hold: basılı tutulunca sürer. */
function bindActionButton(id, fn, hold = false) {
  const el = document.getElementById(id);
  const fire = () => {
    if (game.adRunning) return false;
    ensureAudio(); fn();
    return true;
  };
  el.addEventListener('pointerdown', e => {
    if (e.button === 0 && fire() && hold && isActive()) attackHolds.add(e.pointerType === 'mouse' ? 'mouse' : e.pointerId);
  });
  /* Parmak kalkınca üretilen sahte tıklamayı, çift dokunuş yakınlaştırmasını ve uzun basış menüsünü engeller. */
  el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  /* detail === 0: fare/dokunmatik değil, klavye veya erişilebilirlik aracıyla etkinleştirme. */
  el.addEventListener('click', e => { if (e.detail === 0) fire(); });
}

function clickAttack(e) {
  ensureAudio();
  if (game.adRunning || e.button !== 0) return;
  pressAttack();
  if (isActive()) attackHolds.add('mouse');
}

export function initInput() {
  window.addEventListener('pointerdown', e => { pointer = e.pointerType || 'mouse'; }, { capture: true, passive: true });
  window.addEventListener('blur', () => { clearInputs(); releaseKeys(true); });
  /* Bazı telefonlar arka plana geçerken blur da keyup da göndermez: dönüşte hiçbir tuş basılı kalmasın. */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInputs(); releaseKeys(true); } });
  window.addEventListener('orientationchange', releaseJoystick); // eski merkez yeni ekranda geçersiz
  window.addEventListener('keydown', e => {
    /* Yalnızca fiziksel tuş konumu: harfe bakılsaydı F klavyede sağa yürümek (KeyD = "e") kasırga açardı. */
    const code = e.code;
    keys[code] = true;
    if (game.adRunning) return;
    if (code === 'Escape') { if (!e.repeat) togglePause(); return; }
    if (!isActive()) return;
    if (code === 'Space') { e.preventDefault(); if (!e.repeat) pressAttack(false); } // basılı tutma: repeatAttack
    else if (code === 'ShiftLeft' || code === 'ShiftRight') doDash();
    else if (code === 'KeyE') doSpin();
    else if (code === 'KeyQ') doUlt();
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.key === 'Meta') releaseKeys(true); // macOS, Cmd basılıyken bırakılan tuşların keyup'ını göndermez
    /* Son tıklanan araç düğmesi odakta kaldıysa Boşluk onu da tetiklemesin. */
    if (e.code === 'Space' && isActive()) e.preventDefault();
  });

  /* Bırakma pencereden dinlenir: parmak veya fare düğmenin dışına kaymış olabilir. */
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => { attackHolds.delete(e.pointerId); });
  window.addEventListener('mouseup', e => { if (e.button === 0) attackHolds.delete('mouse'); });
  window.addEventListener('mousemove', e => { if (!(e.buttons & 1)) attackHolds.delete('mouse'); }); // pencere dışında bırakıldıysa

  /* joyZone ekranın sol altını kaplar; fareyle oynarken orada da sol tık vuruş yapmalı. */
  for (const el of [canvas, joyZone]) {
    el.addEventListener('mousedown', clickAttack);
    el.addEventListener('contextmenu', e => e.preventDefault()); // menü açılınca keyup kaybolur, tuş takılı kalır
  }

  joyZone.addEventListener('touchstart', e => {
    if (game.adRunning || !isActive()) return;
    e.preventDefault(); ensureAudio();
    if (joy.active && Array.from(e.touches).some(t => t.identifier === joy.id)) return;
    const t = e.changedTouches[0];
    joy.active = true; joy.id = t.identifier;
    joy.ox = t.clientX; joy.oy = t.clientY; joy.dx = 0; joy.dy = 0;
    /* joyBase, joyZone'un içinde konumlanır: ekran koordinatını bölgeye çevir. */
    const zone = joyZone.getBoundingClientRect();
    joyBase.style.left = `${joy.ox - zone.left}px`;
    joyBase.style.top = `${joy.oy - zone.top}px`;
    joyBase.style.display = 'block';
    joyKnob.style.transform = 'translate(-50%,-50%)';
  }, { passive: false });

  joyZone.addEventListener('touchmove', e => {
    if (!joy.active) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== joy.id) continue;
      const dx = t.clientX - joy.ox, dy = t.clientY - joy.oy;
      const d = Math.hypot(dx, dy) || 1, c = Math.min(d, JOY_RADIUS);
      joy.dx = (dx / d) * (c / JOY_RADIUS); joy.dy = (dy / d) * (c / JOY_RADIUS);
      joyKnob.style.transform = `translate(calc(-50% + ${(dx / d) * c}px), calc(-50% + ${(dy / d) * c}px))`;
    }
  }, { passive: false });

  const endJoy = e => {
    for (const t of e.changedTouches) if (t.identifier === joy.id) releaseJoystick();
  };
  joyZone.addEventListener('touchend', endJoy);
  joyZone.addEventListener('touchcancel', endJoy);

  bindActionButton('btnAttack', pressAttack, true);
  bindActionButton('btnDash', doDash);
  bindActionButton('btnSpin', doSpin);
  bindActionButton('btnUlt', doUlt);
  bindActionButton('pauseBtn', togglePause);
}

/* ==================== EFEKT YARDIMCILARI ==================== */
function nearestEnemy(from, maxD, skip = null) {
  let best = null, bd = maxD * maxD;
  const { x, y } = from;
  for (const en of game.enemies) {
    if (en.hp <= 0 || (skip && skip.has(en))) continue;
    const dx = en.x - x, dy = en.y - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = en; }
  }
  return best;
}
function addFx(x, y, col, n = 8, speed = 180) { burst(game.fx, P.GLOW, x, y, col, n, speed, 0.35, 8); }
/* big: kritik ve yetenek yazıları. Dolu listede en eski yazının nesnesi yeniden kullanılır. */
const MAX_FLOATS = 28;
function addFloat(x, y, txt, col = '#fff', big = false) {
  const f = game.floats.length >= MAX_FLOATS ? game.floats.shift() : {};
  f.x = x; f.y = y; f.txt = txt; f.col = col; f.big = big; f.life = f.max = big ? 0.95 : 0.75;
  game.floats.push(f);
}
/* { x, y, angle, arc, reach, life, dir, id, lv, col, col2 }; id < 0: kostüme ait olmayan kesik. */
function addSlash(s) { s.maxLife = s.life; game.slashes.push(s); }
/* Hafif bir vuruş titremesi, sürmekte olan güçlü sarsıntıyı kesmez. */
function shake(t, mag) {
  if (!save.shakeOn || (game.shakeT > 0 && game.shakeMag * game.shakeT / game.shakeDur > mag)) return;
  game.shakeT = game.shakeDur = t; game.shakeMag = mag;
}
/* Vuruş anında dünya kısacık donar. Kaybedilen süre timeDebt'te birikip hemen ardından geri ödenir (bkz. worldStep). */
let lastStop = 0;
function hitStop(sec) {
  if (game.ambient - lastStop < 0.09) return;
  lastStop = game.ambient; game.hitStop = sec;
}

function addBolt(a, b, col = '#48d1ff', width = 1) {
  if (game.bolts.length >= 24) game.bolts.shift();
  game.bolts.push(makeBolt(a, b, col, width));
}

/* ==================== DÖVÜŞ ==================== */
function bumpCombo() {
  game.combo++; game.comboT = 2.6;
  if (game.combo > (save.quests.combo || 0)) save.quests.combo = game.combo;
}
function lifestealOnCrit(isCrit) {
  if (!isCrit || !save.masteries.includes('lifesteal')) return;
  const gain = Math.min(LIFESTEAL.hit, player.leech, 1 - player.hp / player.maxHp);
  if (gain <= 0) return;
  player.leech -= gain; // hak zamanla geri gelir (tickTimers)
  player.hp = Math.min(player.maxHp, player.hp + player.maxHp * gain * (game.isMirror ? DUEL.lifesteal : 1));
}

function checkFtueProgress() {
  if (save.ftueDone) return;
  game.ftueHits++;
  if (game.ftueHits >= 3) {
    save.ftueDone = true;
    save.gold += 100;
    ui.ftueDone();
    addFloat(player.x, player.y - 36, '+100 ALTIN İLK KOMBO!', '#ffe89e');
    persist(true);
  }
}

/* Zırhı uygulayıp hasarı düşer; gerçekleşen hasarı döndürür. */
function damageEnemy(en, raw) {
  const armor = en.ai === 'tank' ? AI_TUNING.tank.armor : 1;
  const val = Math.max(1, cheat('oneHit') ? en.hp : Math.round(raw * armor));
  en.hp -= val; en.flash = 0.12;
  return val;
}

/* Yıldırım Mührü: vurulan düşmandan başlayıp en yakın komşulara zincirlenir. */
function chainLightning(source, raw) {
  const visited = new Set([source]);
  let prev = source;
  for (const mult of CRIT_ARC.falloff) {
    const next = nearestEnemy(prev, CRIT_ARC.range, visited);
    if (!next) break;
    visited.add(next);
    const val = damageEnemy(next, raw * mult);
    addBolt(prev, next);
    addFx(next.x, next.y, '#74efff', 6, 160);
    addFloat(next.x, next.y - next.r - 6, `⚡${val}`, '#74efff');
    prev = next;
  }
  if (visited.size > 1) tone(980, 0.12, 'sawtooth', 0.035, -620);
}

/* Vuruş çarpanı: Kombo Öfkesi ve İnfazcı ustalıkları. */
function furyMult(target) {
  let k = 1;
  if (save.masteries.includes('combo_fury')) k += Math.min(COMBO_FURY.max, Math.floor(game.combo / COMBO_FURY.every) * COMBO_FURY.step);
  if (save.masteries.includes('executioner') && target.hp < target.maxHp * EXECUTE.below) k *= target === game.mirrorBot || target.ai === 'boss' ? EXECUTE.boss : EXECUTE.mult;
  return k;
}

/* Rakibe veya ayna rakibine vuruş; işlediyse true döner. critMul > 0: garantili kritik ve çarpanı.
 * sword: vuruş kılıçtan (savuruş veya kasırga) geldiyse kostüm yeteneği de işler. */
function landHit(target, raw, critMul = 0, sword = false, finisher = false) {
  if (!target || target.hp <= 0 || target.inv > 0) return false; // aynı karede ölmüş veya (ayna) atılıyor olabilir
  const bot = target === game.mirrorBot, isCrit = critMul > 0 || Math.random() < critChance();
  const full = raw * furyMult(target) * (isCrit ? critMul || 2 : 1), a = Math.atan2(target.y - player.y, target.x - player.x);
  const val = bot ? damageBot(target, full) : damageEnemy(target, full);
  if (save.runes.includes('frost_ring')) target.slow = 2.0;
  if (save.runes.includes('flame_edge')) target.hp -= Math.round(val * 0.15);
  lifestealOnCrit(isCrit);
  if (!bot && isCrit && save.runes.includes('crit_arc')) chainLightning(target, full);
  if (sword) onSwordHit(target, raw, a, finisher);

  /* Temas noktası hedefin oyuncuya bakan yüzüdür. Kalabalıkta ilk üç hedeften sonra parçacıklar seyrelir. */
  const q = ++swingHits > 3 ? 0.45 : 1;
  impact(game.fx, skin().id, skinLevel(), target.x - Math.cos(a) * target.r * 0.5, target.y - Math.sin(a) * target.r * 0.5, a, isCrit, q);
  recoil(target, a, isCrit || finisher ? 11 : 6);
  if (isCrit) { hitStop(0.040); shake(0.14, 4); buzz(18); }
  else if (finisher) { hitStop(0.034); shake(0.10, 2.4); buzz(12); }
  else hitStop(0.024);
  addFloat(target.x, target.y - target.r - 6, isCrit ? `💥${val}` : `${val}`, isCrit ? '#ffe89e' : '#fff', isCrit);
  hitSound(sword ? skin().id : -1, isCrit);
  bumpCombo();
  return true;
}
let swingHits = 0; // aynı anda vurulan hedef sayısı (yalnızca efekt yoğunluğu için)

/* Darbe tepkisi: çizimde kısa süreli kayma. Rakibin gerçek konumu değişmez. */
function recoil(t, a, amount) { t.kx = Math.cos(a) * amount; t.ky = Math.sin(a) * amount; }

function damageBot(bot, raw) {
  const val = Math.max(1, cheat('oneHit') ? bot.hp : Math.round(raw));
  bot.hp -= val; bot.flash = 0.14;
  return val;
}
/* Kostüm yeteneği hasarı: kritik, kombo ve rün işletmez. */
function strike(target, raw, col) {
  if (target.hp <= 0 || target.inv > 0) return 0;
  const val = target === game.mirrorBot ? damageBot(target, raw) : damageEnemy(target, raw);
  addFloat(target.x + (Math.random() - 0.5) * 22, target.y - target.r - 18, `${val}`, col);
  return val;
}
bindPassives({ strike, nearest: nearestEnemy, bolt: addBolt, say: (x, y, txt, col) => addFloat(x, y, txt, col, true), slash: addSlash, sound: procSound });

/* Vuruş gerçekten işlediyse true döner (dokunulmazlıkta false). */
function hurtPlayer(amt) {
  if (player.invuln > 0 || !canAct() || cheat('god')) return false;
  let rem = Math.round(amt * hurtMult());
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, rem);
    player.shield -= absorbed; rem -= absorbed;
    if (rem <= 0) addFloat(player.x, player.y - 26, `🛡️-${absorbed}`, '#9ecbff');
  }
  player.invuln = 0.42; shake(0.16, 6.5); buzz(rem > 0 ? 34 : 14);
  if (rem > 0) {
    player.hp -= rem;
    addFloat(player.x, player.y - 26, `-${rem}`, '#ff6b6b');
    tone(120, 0.16, 'sawtooth', 0.08, -45);
  } else {
    tone(300, 0.1, 'square', 0.04, -80);
  }
  if (player.hp <= 0) fall();
  return true;
}
/* Son dalgada geriye canlı rakip ve bekleyen doğuş kalmadı mı? (Rakip, listeden bir sonraki karede çıkar.) */
function battleWon() {
  if (game.isMirror) return game.mirrorBot.hp <= 0;
  return game.wave >= WAVES_PER_STAGE && game.spawnQueue.length === 0 && !game.enemies.some(en => en.hp > 0);
}
function fall() {
  if (battleWon()) { player.hp = 1; return; } // aynı karede ikisi de düştü: zafer oyuncunundur
  if (!game.isMirror && !game.breathUsed && save.masteries.includes('last_breath')) { takeLastBreath(); return; }
  player.hp = 0; persist(false);
  noteLoss();
  if (!game.isMirror && !game.rankedMode) clearRun(); // yenilgi koşuyu bitirir; canlanırsa yeniden yazılır
  if (game.isMirror) openEnd('🪞 YENİLDİN!', 'Gölge hâlin seni alt etti. Uyarılarını izle, taktiğini değiştirip tekrar dene.', false);
  else openEnd('💀 YENİLDİN!', `${game.stage}. bölümde düştün. Kazandığın +${game.earnedGold} 🪙 kasana kaydedildi!${resolveNote()}`, false);
}
/* Son Nefes ustalığı: bölümde bir kez, düşüren darbe öldürmez. */
function takeLastBreath() {
  game.breathUsed = true;
  player.hp = Math.round(player.maxHp * LAST_BREATH.heal);
  player.invuln = Math.max(player.invuln, LAST_BREATH.safe);
  addFloat(player.x, player.y - 34, '✨ SON NEFES!', '#8dffb5', true);
  ring(game.fx, player.x, player.y, 10, 130, 0.5, '#8dffb5');
  buzz(45);
}
/* Aynanın yakması: kalkanı ve dokunulmazlığı yok sayar, ATIL söndürür (bkz. doDash). */
function scorchPlayer(amt) {
  if (!canAct() || cheat('god')) return;
  player.hp -= amt * hurtMult();
  if (player.hp <= 0) fall();
}

/* Kararlılık açıkken yenilgi ve duraklatma metnine eklenir. */
function resolveNote() { const t = resolveText(); return t && ` ${t}: aldığın hasar azaldı, vazgeçme!`; }

/* Zafer nefesinde oyuncu yalnızca yürür: vurmaz, atılmaz, hasar almaz. */
const canAct = () => isActive() && game.victoryT <= 0;
const DUEL_RANGE = 240; // rakip bu kadar yakındaysa savuruş, atılma ve kasırga oyuncunun taktiğine (dna) sayılır
const nearFoe = () => game.mirrorBot || nearestEnemy(player, 320);
const inDuel = foe => foe !== null && dist(foe, player) - foe.r < DUEL_RANGE; // boşa sallanan kılıç, boşa atılma taktiği bozmaz
/* held: savuruşu yeni bir basış değil, basılı duran tuş üretti. Kılıç Çarpışması bilinçli bir basış ister. */
function doAttack(held = false) {
  if (!canAct() || player.atkTimer > 0) return;
  const bot = game.mirrorBot, near = nearFoe();
  if (near) player.angle = Math.atan2(near.y - player.y, near.x - player.x);
  const gap = held ? 0 : player.sinceSwing;
  player.sinceSwing = 0;
  player.combo = (player.combo % 3) + 1;
  player.comboReset = 1.05;
  const finisher = player.combo === 3;
  player.atkTimer += (finisher ? 0.32 : 0.21) / (game.freezeTimer > 0 ? FREEZE_ATK_SPEED : 1) / (player.warpT > 0 ? WARP.atk : 1);
  player.swingDur = 0.20;
  const arc = (finisher ? 2.15 : 1.55) * game.runBuffs.wide;
  const dir = player.combo === 2 ? -1 : 1;
  player.swingStart = player.angle - (arc / 2) * dir;
  player.swingEnd = player.angle + (arc / 2) * dir;
  player.x = clampX(player.x + Math.cos(player.angle) * 14, 70);
  player.y = clampY(player.y + Math.sin(player.angle) * 14, 70);

  const sk = skin();
  const reach = (finisher ? 115 : 96) * game.runBuffs.wide;
  addSlash({ x: player.x, y: player.y, angle: player.angle, arc, reach, life: 0.24, dir, id: sk.id, lv: skinLevel(), col: sk.fx, col2: sk.fx2 });
  tone(220 + player.combo * 60, 0.12, 'triangle', 0.08, -90);
  if (inDuel(near)) save.dna.attacks++;
  checkFtueProgress();

  let hit = null, hitD = Infinity; // en yakın isabet: yetenekler oradan başlar
  const base = dmg() * (finisher ? 1.55 * finisherMult() : 1.0), sure = sureCrit();
  swingHits = 0;
  for (const en of game.enemies) {
    const d = dist(en, player);
    if (d > reach + en.r) continue;
    let diff = Math.atan2(en.y - player.y, en.x - player.x) - player.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    if ((Math.abs(diff) <= arc * 0.6 || d < en.r + 24) && landHit(en, base, sure, true, finisher) && d < hitD) { hit = en; hitD = d; }
  }
  if (bot && dist(bot, player) <= reach + bot.r) {
    const met = meetSwing(bot, finisher, gap);
    if (met === 'clash') { clash(bot); return; } // çarpışan savuruş hasar da yetenek de işletmez
    if (met === 'miss') addFloat(bot.x, bot.y - 44, '💨 KAÇINDI', '#c9b6ff');
    else if (landHit(bot, base, sure, true, finisher)) hit = bot;
  }
  /* Kan Yakutu: boşa sallanan kılıç sayılmaz; aynı savuruşta kaç rakip vurulursa vurulsun 1 sayılır. */
  if (hit && ++game.hitCount % 8 === 0 && save.runes.includes('vamp_gem')) {
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.06));
    addFloat(player.x, player.y - 28, '+Can', '#3cd070');
  }
  if (finisher && save.masteries.includes('sword_wave')) {
    game.projectiles.push({
      fromPlayer: true, look: 'wave', x: player.x, y: player.y,
      vx: Math.cos(player.angle) * 540, vy: Math.sin(player.angle) * 540,
      r: 17, dmg: base * 0.75, life: 0.85, col: sk.fx, hitSet: new Set() // delici: her hedefe bir kez vurur
    });
  }
  onSwing(hit, finisher, reach);
}

/* Kılıç Çarpışması: aynanın kendi tarafı mirror.js'tedir (sersemleme, geri itilme). */
function clash(bot) {
  const a = Math.atan2(player.y - bot.y, player.x - bot.x), x = (player.x + bot.x) / 2, y = (player.y + bot.y) / 2 - 6;
  player.kbT = 0.1; player.kbVx = Math.cos(a) * 260; player.kbVy = Math.sin(a) * 260;
  player.invuln = Math.max(player.invuln, CLASH.invuln);
  player.atkTimer = Math.min(player.atkTimer, CLASH.next); // giriş tamponundan kısa: çarpışmadan sonraki basış yutulmaz
  clashFx(game.fx, x, y, a);
  addFloat(x, y - 40, '⚔️ ÇARPIŞMA!', '#fff3bd', true);
  hitStop(CLASH.stop); shake(0.16, 5); buzz(30);
  clashSound();
}

function doDash() {
  if (!canAct() || player.dashCd > 0) return;
  player.dashCd = 2.3 * cdr() * dashRest(); player.dashT = 0.17; player.kbT = 0;
  player.invuln = Math.max(player.invuln, 0.28); // canlanma korumasını kısaltma
  const ang = Math.hypot(player.vx, player.vy) > 10 ? Math.atan2(player.vy, player.vx) : player.angle;
  player.dashVx = Math.cos(ang) * spd() * 2.8; player.dashVy = Math.sin(ang) * spd() * 2.8;
  player.dashA = ang; player.ghostT = 0;
  if (player.burnT > 0) { player.burnT = 0; addFloat(player.x, player.y - 40, '💨 ALEV SÖNDÜ', '#9effbf'); }
  onDashStart();
  if (inDuel(nearFoe())) save.dna.dashes++;
  dashStart(game.fx, skin().id, skinLevel(), player.x, player.y, ang);
  tone(340, 0.13, 'sine', 0.07, 150);
}

/* Çekim Kasırgası: hedefi, oyuncuyla arasındaki mesafenin bir kısmı kadar çeker. */
function pullToPlayer(target) {
  const f = target.ai === 'tank' ? AI_TUNING.tank.pullFactor : 0.35;
  target.x = clampX(target.x + (player.x - target.x) * f);
  target.y = clampY(target.y + (player.y - target.y) * f);
}

function doSpin() {
  if (!canAct() || player.spinCd > 0) return;
  const guard = save.masteries.includes('wind_guard');
  player.spinCd = 6.2 * cdr() * (guard ? 1 - WIND_GUARD.cut : 1); player.spinT = 0.42;
  const sk = skin();
  const hasPull = save.masteries.includes('spin_pull');
  const r = (hasPull ? SPIN_RADIUS.pull : SPIN_RADIUS.base) * game.runBuffs.wide;
  const d = dmg() * (hasPull ? SPIN_DMG.pull : SPIN_DMG.base);
  if (hasPull) player.invuln = Math.max(player.invuln, PULL_GUARD);
  addSlash({ x: player.x, y: player.y, angle: player.angle, arc: TAU, reach: r, life: 0.38, dir: 1, id: sk.id, lv: skinLevel(), col: sk.fx, col2: sk.fx2 });
  addFx(player.x, player.y, sk.fx2, 12, 260);
  shake(0.18, 6); buzz(20);
  tone(260, 0.28, 'triangle', 0.08, 180);
  if (inDuel(nearFoe())) save.dna.spins++;
  if (guard) sweepShots(r);
  let hit = null, hitD = Infinity;
  const sure = sureCrit();
  swingHits = 0;
  for (const en of game.enemies) {
    const near = dist(en, player);
    if (near > r + en.r) continue;
    if (hasPull) pullToPlayer(en);
    if (landHit(en, d, sure, true) && near < hitD) { hit = en; hitD = near; }
  }
  const bot = game.mirrorBot;
  if (bot && dist(bot, player) <= r + bot.r) {
    if (hasPull) pullToPlayer(bot);
    if (landHit(bot, d, sure, true)) hit = bot;
  }
  onSwing(hit, false, r);
}

/* Rüzgâr Siperi: kasırganın alanındaki rakip mermileri dağılır (kapladığı yer bir sonraki adımda boşalır). */
function sweepShots(r) {
  for (const p of game.projectiles) {
    if (p.fromPlayer || !within(p, player, r + p.r)) continue;
    p.life = 0; p.dmg = 0;
    addFx(p.x, p.y, p.col, 4, 140);
  }
  dropSpent();
}
/* Ömrü biten mermileri yerinde ayıklar. */
function dropSpent() {
  const list = game.projectiles;
  let n = 0;
  for (const p of list) if (p.life > 0) list[n++] = p;
  list.length = n;
}

/* Kıyamet Meteoru'nun düştüğü yer: rakip sersemler, hazırladığı saldırı bozulur, alandaki rakip mermileri yok olur. */
function dropMeteor(en) {
  en.stun = en.ai === 'boss' ? METEOR.bossStun : METEOR.stun;
  en.phase = 'stalk'; en.phaseT = 0; en.dashes = 0; en.slamT = 0;
  for (const p of game.projectiles) if (!p.fromPlayer && within(p, en, METEOR.radius + p.r)) p.life = 0;
  addFx(en.x, en.y, '#ff6b2b', 12, 300);
  ring(game.fx, en.x, en.y, 14, METEOR.radius, 0.36, '#ffd27a');
}

function doUlt() {
  const u = ult();
  if (!canAct() || !u || player.ultCd > 0) return;
  player.ultCd = u.cd * cdr();
  shake(0.3, 10); buzz(40);
  swingHits = 0;
  tone(520, 0.3, 'triangle', 0.08, 240);
  if (u.id === 'meteor') {
    addFloat(player.x, player.y - 34, '☄️ KIYAMET METEORU!', '#ffe89e', true);
    for (const en of game.enemies) if (landHit(en, dmg() * METEOR.dmg)) dropMeteor(en);
    dropSpent();
    if (game.mirrorBot) { game.mirrorBot.inv = 0; landHit(game.mirrorBot, dmg() * METEOR.mirrorDmg); } // ulti, atılan aynaya da değer
  } else if (u.id === 'freeze') {
    game.freezeTimer = game.isMirror ? DUEL.freeze : FREEZE_TIME;
    addFloat(player.x, player.y - 34, '⏳ ZAMAN DONDU!', '#74efff', true);
    ring(game.fx, player.x, player.y, 20, 620, 0.5, '#74efff');
    addFx(player.x, player.y, '#74efff', 20, 260);
  } else if (u.id === 'shadow') {
    addFloat(player.x, player.y - 34, '👥 GÖLGE ORDUSU!', '#d8b4fe', true);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      game.clones.push({ x: player.x + Math.cos(a) * 55, y: player.y + Math.sin(a) * 55, angle: a, life: 8, cd: 0.25 });
    }
  }
}

/* ==================== TUZAKLAR ==================== */
function triggerTrap(tr) { spawnHazards(tr, player.x, player.y, Math.round(14 + game.stage * 0.42), game.hazards); }

function updateTraps(dt) {
  if (game.freezeTimer > 0) return; // Zaman Dondurma: sayaçlar durur, donmuş tuzak zarar vermez ve çekmez
  if (!game.isMirror) {
    const { activeTraps, trapTimers } = game;
    for (let i = 0; i < activeTraps.length; i++) {
      trapTimers[i] -= dt;
      if (trapTimers[i] <= 0) { triggerTrap(activeTraps[i]); trapTimers[i] = activeTraps[i].cd; }
    }
  }
  for (let i = game.hazards.length - 1; i >= 0; i--) {
    const h = game.hazards[i];
    if (!stepHazard(h, dt)) {
      if (h.warn <= 0 && (h.look === 'meteor' || h.look === 'quake')) shake(0.22, 6);
      continue;
    }
    if (h.kind === 'flame' || h.kind === 'laser') {
      if (Math.abs(player.y - h.y) < 32) hurtPlayer(h.dmg);
    } else {
      const d = dist(player, h);
      if (h.kind === 'saw') { if (d < h.r + player.r) hurtPlayer(h.dmg); }
      else if (h.kind === 'quake') { if (Math.abs(d - h.r) < 22) hurtPlayer(h.dmg); }
      else if (h.kind === 'soul') { if (d < h.r) hurtPlayer(h.dmg); }
      else {
        if (h.pull && d < h.r * 1.45 && d > 10) {
          player.x += ((h.x - player.x) / d) * 95 * dt;
          player.y += ((h.y - player.y) / d) * 95 * dt;
        }
        if (d < h.r) {
          if (h.slow) player.slowT = 0.6;
          hurtPlayer(h.dmg);
        }
      }
    }
    if (!isActive()) return;
    if (h.active <= 0) game.hazards.splice(i, 1);
  }
}

/* ==================== RAKİP YAPAY ZEKÂSI ==================== */
function spawnEnemy(q) {
  const t = q.tpl, stage = game.stage, hp = Math.round(t.hp * q.scale);
  game.enemies.push({
    id: t.id, ai: t.ai, col: t.col, r: t.r, x: q.x, y: q.y, hp, maxHp: hp,
    dmg: Math.round(t.dmg * enemyDmgScale(stage)), spd: t.spd * enemySpdScale(stage), cd: 1.1 + Math.random(),
    flash: 0, slow: 0, stun: 0, gold: Math.round((t.ai === 'boss' ? 48 : 8) * (1 + stage * 0.1)),
    phase: 'stalk', phaseT: 0, aim: 0, dashes: 0,           // hamle: atılgan ve ara boss (dashes: kalan hamle)
    stepT: Math.random() * 3,                               // tank
    kit: bossKit(t.id), slamCd: AI_TUNING.boss.slamFirst, slamT: 0, dashCd: AI_TUNING.bossDash.cooldown * 0.6, // boss
    burnT: 0, burnDps: 0,                                   // Cehennem Ateşi
    walk: Math.random() * 6, move: 0, atk: 0, kx: 0, ky: 0, seed: Math.random() * 10, enraged: false // yalnızca görünüm
  });
  ring(game.fx, q.x, q.y, 6, t.r * 2.4, 0.3, t.col);
}

function shootAt(en, angle, speed, r, damage, life, col) {
  game.projectiles.push({
    fromPlayer: false, x: en.x, y: en.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r, dmg: damage * burnWeak(en), life, col, look: shotLook(en.id, en.ai)
  });
  en.atk = STRIKE;
}
function moveAlong(en, ux, uy, speed, dt) { en.x += ux * speed * dt; en.y += uy * speed * dt; }

/* Her davranış: (düşman, oyuncuya birim yön ux/uy, mesafe d, hız s, geçen süre dt) */
const BEHAVIORS = {
  melee(en, ux, uy, d, s, dt) { moveAlong(en, ux, uy, s, dt); },

  ranged(en, ux, uy, d, s, dt) {
    if (!takeAim(en, ux, uy, d, s, dt)) return;
    if (en.cd <= 0) { en.cd = 2.1; shootAt(en, Math.atan2(uy, ux), 310, 7, en.dmg, 2.5, en.col); }
  },

  mage(en, ux, uy, d, s, dt) {
    if (!takeAim(en, ux, uy, d, s, dt)) return;
    if (en.cd <= 0) {
      en.cd = 2.4;
      for (const off of [-0.25, 0, 0.25]) shootAt(en, Math.atan2(uy, ux) + off, 310, 7, en.dmg, 2.5, en.col);
    }
  },

  /* Ağır adım: hız her adımda yükselip düşer; yere basınca toz kaldırır. */
  tank(en, ux, uy, d, s, dt) {
    const before = Math.floor(en.stepT);
    en.stepT += dt * 1.25;
    moveAlong(en, ux, uy, s * (0.30 + 0.86 * Math.abs(Math.sin(en.stepT * Math.PI))), dt);
    if (Math.floor(en.stepT) !== before && d < 420) burst(game.fx, P.SMOKE, en.x, en.y + en.r, '#8d7a68', 3, 60, 0.45, 12);
  },

  dasher(en, ux, uy, d, s, dt) {
    if (dashStep(en, ux, uy, s, dt)) return;
    moveAlong(en, ux, uy, s, dt);
    en.cd -= dt;
    if (en.cd <= 0 && d < lungeLength(en) + 50) startDash(en, ux, uy, 1);
  },

  /* Saldırı düzeni en.kit'ten gelir: mermi halkası veya yelpazesi, işaretlenen yer sarsıntısı, nişan çizgili hamle. */
  boss(en, ux, uy, d, s, dt) {
    const t = AI_TUNING.boss, { kit } = en, rage = isEnraged(en);
    en.slamCd -= dt; en.dashCd -= dt;
    if (en.slamT > 0) { // sarsıntıya hazırlanırken yerinde durur
      en.slamT -= dt;
      if (en.slamT <= 0) bossSlam(en);
      return;
    }
    if (dashStep(en, ux, uy, s, dt)) return;
    if (kit.kite) keepDistance(en, ux, uy, d, s, dt); else moveAlong(en, ux, uy, s, dt);
    en.cd -= dt;
    if (kit.slam && en.slamCd <= 0 && d < t.slamRange) {
      en.slamCd = t.slamCd * (rage ? BOSS_RAGE.slamCd : 1); en.slamT = slamWindup(en.id);
      tone(150, 0.4, 'sawtooth', 0.05, 90);
    } else if (kit.dashes > 0 && en.dashCd <= 0 && d < lungeLength(en) + 60) {
      startDash(en, ux, uy, kit.dashes);
    } else if (en.cd <= 0) {
      en.cd = t.ringCd * (rage ? BOSS_RAGE.shotCd : 1);
      bossShots(en, Math.atan2(uy, ux));
    }
  }
};

/* Hamle: nişan al (dur) → kilitli yöne atıl → sersemle. Sürerken true döner. */
function startDash(en, ux, uy, times) {
  en.dashes = times; en.phase = 'windup'; en.phaseT = dashTuning(en).windup; en.aim = Math.atan2(uy, ux);
}
function dashStep(en, ux, uy, s, dt) {
  if (en.phase === 'stalk') return false;
  const t = dashTuning(en);
  en.phaseT -= dt;
  if (en.phase === 'windup') {
    if (en.phaseT > t.lockAt) en.aim = Math.atan2(uy, ux);
    if (en.phaseT <= 0) {
      en.phase = 'lunge'; en.phaseT = t.lunge; en.atk = t.lunge;
      addFx(en.x, en.y, en.col, 5, 130);
      tone(300, 0.1, 'sine', 0.035, 160);
    }
  } else if (en.phase === 'lunge') {
    moveAlong(en, Math.cos(en.aim), Math.sin(en.aim), s * t.lungeSpeed, dt);
    if (en.phaseT > 0) return true;
    if (en.dashes > 1) startDash(en, ux, uy, en.dashes - 1);
    else { en.phase = 'recover'; en.phaseT = t.recover; }
  } else {
    moveAlong(en, ux, uy, s * t.recoverSpeed, dt);
    if (en.phaseT > 0) return true;
    en.phase = 'stalk';
    if (en.kit) en.dashCd = t.cooldown * (isEnraged(en) ? BOSS_RAGE.slamCd : 1);
    else en.cd = t.cooldown + Math.random() * 0.6;
  }
  return true;
}

function bossShots(en, a) {
  const { fan, spread } = en.kit, n = fan || AI_TUNING.boss.ringShots, col = ENEMIES[en.id].mid ? en.col : '#ffae42';
  for (let k = 0; k < n; k++) {
    shootAt(en, fan ? a + (k - (n - 1) / 2) * spread : (k / n) * TAU + game.ambient, 260, 8, en.dmg * 0.85, 2.6, col);
  }
}

function keepDistance(en, ux, uy, d, s, dt) {
  if (d > 310) moveAlong(en, ux, uy, s, dt);
  else if (d < 180) moveAlong(en, -ux, -uy, s * 0.55, dt);
}

/* Okçu ve büyücü: ekrandaysa mesafesini korur ve atış sayacı işler. Ekran dışındaysa ateş etmez, görünene kadar sokulur. */
function takeAim(en, ux, uy, d, s, dt) {
  const { range, edge, hold } = AI_TUNING.shooter;
  if (d < range && inView(en, -edge)) { keepDistance(en, ux, uy, d, s, dt); en.cd -= dt; return true; }
  moveAlong(en, ux, uy, s, dt);
  en.cd = Math.max(en.cd - dt, hold);
  return false;
}

function bossSlam(en) {
  const { chill } = en.kit, radius = slamRadius(en), col = chill ? '#5cc8ff' : '#ff8c42', pale = chill ? '#dff6ff' : '#ffe0a8';
  en.atk = STRIKE;
  addSlash({ x: en.x, y: en.y, angle: 0, arc: TAU, reach: radius, life: 0.38, dir: 1, id: -1, lv: 5, col, col2: pale });
  ring(game.fx, en.x, en.y, en.r, radius, 0.3, pale);
  addFx(en.x, en.y, col, 16, 420);
  burst(game.fx, P.DUST, en.x, en.y, '#8d7a68', 10, 380, 0.5, 5);
  shake(0.32, 11); buzz(45);
  tone(95, 0.35, 'sawtooth', 0.09, -40);
  if (dist(en, player) < radius && hurtPlayer(en.dmg * AI_TUNING.boss.slamDmg * burnWeak(en)) && chill) player.slowT = Math.max(player.slowT, chill);
}

function killEnemy(i) {
  const en = game.enemies[i], boss = en.ai === 'boss', [col, col2] = enemyShards(en.id);
  const g = Math.max(1, Math.round(en.gold * goldMult() * killGoldMult()));
  game.earnedGold += g; save.gold += g;
  save.quests.kills = (save.quests.kills || 0) + 1;
  shatter(game.fx, enemySprite(en.id, 2), en.x, en.y, en.r * (boss ? 3 : 2.6), col, col2, Math.atan2(en.y - player.y, en.x - player.x), boss);
  if (boss) { shake(0.5, 12); buzz(70); tone(80, 0.6, 'sawtooth', 0.09, -30); }
  game.enemies.splice(i, 1);
  onKill(en);
  persistThrottled();
}

/* Yalnızca görünümü besleyen alanlar: yürüyüş, vuruş pozu, darbe tepkisi ve boss öfkesi. */
function animateEnemy(en, px, py, dt) {
  const v = dt > 0 ? Math.hypot(en.x - px, en.y - py) / dt : 0;
  en.move += ((v > 12 ? 1 : 0) - en.move) * Math.min(1, dt * 10);
  en.walk += Math.min(v, 260) * dt * 0.085;
  if (en.atk > 0) en.atk -= dt;
  const k = Math.max(0, 1 - dt * 16); en.kx *= k; en.ky *= k;
  if (!en.enraged && isEnraged(en)) {
    en.enraged = true;
    addFloat(en.x, en.y - en.r * 2.6, '🔥 ÖFKELENDİ!', '#ff8a6a', true);
    ring(game.fx, en.x, en.y, 20, 200, 0.45, '#ff3b2a'); addFx(en.x, en.y, '#ff3b2a', 16, 300);
    shake(0.3, 7); tone(120, 0.5, 'sawtooth', 0.07, 160);
  }
}

function updateEnemies(dt) {
  const edt = game.freezeTimer > 0 ? 0 : dt;
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const en = game.enemies[i];
    if (en.flash > 0) en.flash -= dt;
    if (en.slow > 0) en.slow -= dt;
    tickBurn(en, dt);
    if (en.hp <= 0) { killEnemy(i); continue; }
    const awake = edt > 0 && !(en.stun > 0); // donuk veya sersem rakip karar almaz, değince zarar vermez
    if (en.stun > 0) en.stun -= edt;

    const px = en.x, py = en.y;
    const dx = player.x - en.x, dy = player.y - en.y, d = Math.hypot(dx, dy) || 1;
    const slow = en.slow > 0 ? (en.ai === 'tank' ? AI_TUNING.tank.slowFactor : SLOW_FACTOR) : 1;
    if (awake) BEHAVIORS[en.ai](en, dx / d, dy / d, d, en.spd * slow, edt);
    en.x = clampX(en.x); en.y = clampY(en.y);
    animateEnemy(en, px, py, edt);

    if (awake && isActive() && within(en, player, en.r + player.r - 2)) {
      const landed = hurtPlayer(en.dmg * burnWeak(en));
      if (landed) en.atk = STRIKE;
      if (landed && (en.ai === 'tank' || en.kit?.shove)) {
        player.kbT = 0.14;
        player.kbVx = (dx / d) * AI_TUNING.tank.knockback;
        player.kbVy = (dy / d) * AI_TUNING.tank.knockback;
      }
    }
    if (!isActive()) return;
  }
}

/* ==================== AYNA RAKİBİ ==================== */
bindMirror({
  hurt: hurtPlayer, scorch: scorchPlayer, slash: addSlash, shake, sound: mirrorSound,
  say: (x, y, txt, col) => addFloat(x, y, txt, col, true)
});

function updateMirrorBot(dt) {
  const m = game.mirrorBot;
  if (!m) return;
  if (m.flash > 0) m.flash -= dt;
  if (m.slow > 0) m.slow -= dt;
  tickBurn(m, dt);
  if (m.hp <= 0) { winMirror(); return; }
  stepMirror(m, dt);
}

function winMirror() {
  const { mirrorLvl: level, mirrorTierIdx: tier } = game;
  const key = mirrorKey(level, tier), reward = mirrorReward(level, tier);
  const already = !!save.mirrorCleared[key];
  if (!already) { save.mirrorCleared[key] = true; save.gold += reward; }
  const unlocksPvp = level === TRUE_MIRROR.level && !save.pvpUnlocked;
  if (unlocksPvp) save.pvpUnlocked = true;
  persist(true);
  beginVictory(VICTORY.boss, () => openEnd('🏆 AYNA DÜELLOSU KAZANILDI!',
    (already ? 'Bu kademeyi daha önce geçmiştin.' : `İlk Zafer Ödülü: +${reward} 🪙`)
      + (unlocksPvp ? ' • ⚔️ Online PvP Açıldı!' : ''),
    false, nextTier()));
}
/* Bu zaferle açılan sonraki kademe: { name, go } veya null (son kademe ve Gerçek Ayna). */
function nextTier() {
  const { mirrorLvl: level, mirrorTierIdx: tier, mirrorLook } = game;
  if (level === TRUE_MIRROR.level || tier + 1 >= MIRROR_TIERS.length) return null;
  return { name: MIRROR_TIERS[tier + 1], go: () => startMirror(level, tier + 1, mirrorLook, { ranked: game.rankedMode }) };
}

/* ==================== BÖLÜM AKIŞI ==================== */
/* Güvenli an: savaş sürmüyor. Kalite koruması çözünürlüğü değiştirecekse şimdi değiştirir, dövüşün ortasında takılma olmaz. */
function calmMoment() { if (settlePace()) resize(); }

function resetCombatState() {
  clearInputs();
  for (const k of ['enemies', 'projectiles', 'slashes', 'floats', 'hazards', 'spawnQueue', 'clones', 'bolts', 'activeTraps', 'trapTimers']) game[k] = [];
  game.freezeTimer = 0; game.combo = 0; game.comboT = 0; game.hitCount = 0; game.ftueHits = 0; game.shakeT = 0; game.hitStop = 0; game.timeDebt = 0;
  game.fx.clear(); for (const g of game.ghosts) g.life = 0;
  resetPassives();
  game.isMirror = false; game.mirrorBot = null;
  game.victoryT = 0; game.victoryDone = null; game.breathUsed = false;
  Object.assign(player, {
    vx: 0, vy: 0, angle: 0, combo: 0, comboReset: 0, atkTimer: 0, swingDur: 0, slowT: 0, shield: 0,
    dashCd: 0, dashT: 0, spinCd: 0, spinT: 0, ultCd: 0, invuln: 0.45, kbT: 0, move: 0, leech: LIFESTEAL.pool,
    warpT: 0, burnT: 0, sinceSwing: 9
  });
}

/* kept: yarım kalan savaştan dönülüyorsa oradaki { hp, shield, revived, breath }. opts: { ranked } Faz 4 kancası. */
export function startStage(s, resetRun = true, wave = 1, kept = null, opts = null) {
  ensureDailyReset();
  resetCombatState(); calmMoment();
  if (opts && typeof opts.ranked === 'boolean') game.rankedMode = opts.ranked;
  game.stage = clamp(s, 1, MAX_STAGE);
  game.wave = wave; game.earnedGold = 0; game.revivedThisStage = false;
  if (resetRun) game.runBuffs = freshRunBuffs();
  player.x = ARENA_W / 2; player.y = ARENA_H / 2;
  player.maxHp = maxHp(); player.hp = player.maxHp;
  player.shield = waveShield() + game.runBuffs.bonusShield;
  if (kept) {
    player.hp = Math.max(1, Math.round(player.maxHp * kept.hp));
    if (kept.shield !== null) player.shield = kept.shield;
    game.revivedThisStage = kept.revived; game.breathUsed = kept.breath;
  }
  checkpoint();
  camera.x = player.x; camera.y = player.y;
  game.activeTraps = trapsAt(game.stage);
  game.trapTimers = game.activeTraps.map((t, i) => 4 + i * 3);
  beginWave();
  /* İlk kez karşılaşılan rakip/tuzak varsa savaş, oyuncu kartı kapatana kadar başlamaz. */
  const fresh = introsFor(game.stage, save.seenIntros);
  if (fresh.length > 0) {
    game.mode = 'intro';
    ui.hideBattle();
    persist(false);
    ui.showIntro(fresh);
    return;
  }
  game.mode = 'playing';
  ui.showBattle();
  persist(false);
}

/* Tanıtım kartındaki "Savaşa Başla": gösterilenler görülmüş sayılır, sayaçlar şimdi işlemeye başlar. */
export function beginBattle() {
  if (game.mode !== 'intro') return;
  for (const x of introsFor(game.stage, save.seenIntros)) save.seenIntros.push(x.id);
  clearInputs();
  game.mode = 'playing';
  persist(false);
  ui.showBattle();
}

const bossOf = stage => ENEMIES.find(e => e.stage === stage && e.ai === 'boss');
function beginWave() {
  const { stage, wave } = game;
  const pool = ENEMIES.filter(e => e.stage <= stage && e.ai !== 'boss');
  const boss = bossOf(stage);
  const n = Math.min(15, 4 + Math.floor(stage * 0.12) + (wave === 2 ? 2 : 0));
  const scale = enemyHpScale(stage);
  game.spawnQueue = [];
  for (let i = 0; i < n; i++) {
    const tpl = (i < 2 && pool.length > 1) ? pool[pool.length - 1] : pool[Math.floor(Math.random() * pool.length)];
    const a = Math.random() * TAU, far = 420 + Math.random() * 320;
    game.spawnQueue.push({
      tpl, scale,
      x: clampX(player.x + Math.cos(a) * far, 120), y: clampY(player.y + Math.sin(a) * far, 120),
      t: 1.4 + i * 0.24
    });
  }
  if (wave === WAVES_PER_STAGE && boss) {
    game.spawnQueue.push({ tpl: boss, scale: scale * bossHpScale(stage), x: ARENA_W / 2 + 380, y: ARENA_H / 2, t: 1.7 });
  }
}

const WAVE_HEAL = 0.2; // dalga arasında yenilenen can oranı
function startNextWave() {
  game.wave++;
  const rested = game.runBuffs.restStage === game.stage; // Şifa Molası kartı
  player.hp = rested ? player.maxHp : Math.min(player.maxHp, player.hp + player.maxHp * WAVE_HEAL);
  const shield = waveShield();
  if (shield > player.shield) {
    player.shield = shield;
    addFloat(player.x, player.y - 52, `🛡️ Kalkan ${shield}`, '#9ecbff');
  }
  addFloat(player.x, player.y - 34, `DALGA ${game.wave}!`, '#ffe89e', true);
  beginWave();
  persist(false); checkpoint(); // toplanan altın: dövüşün ortasında değil, dalga arasında yazılır
}

/* look: yalnızca Sandbox'ta, aynanın kostümünü ve ultisini seçer. */
export function startMirror(level, tierIdx, look = null, opts = null) {
  ensureDailyReset();
  resetCombatState(); calmMoment();
  game.rankedMode = Boolean(opts?.ranked);
  if (!game.rankedMode) clearRun(); // düello kartsız başlar: arayüz, süren koşu varsa önce sorar
  game.mirrorLook = isSandbox() ? look : null;
  game.isMirror = true; game.mirrorLvl = level; game.mirrorTierIdx = tierIdx; game.revivedThisStage = true;
  game.runBuffs = freshRunBuffs();
  player.x = ARENA_W / 2 - 220; player.y = ARENA_H / 2;
  player.maxHp = maxHp(); player.hp = player.maxHp;
  player.shield = waveShield();
  camera.x = ARENA_W / 2; camera.y = ARENA_H / 2;
  game.mirrorBot = createMirror(level, tierIdx, game.mirrorLook);
  game.mode = 'mirror';
  ui.showBattle();
}

/* ==================== ZAFER NEFESİ ==================== */
/* Son vuruştan sonuç ekranına kadar geçen kısa süre (sn). Ödül, nefes başlamadan işlenip kaydedilmiştir: oyuncu bu
 * sırada çıksa da kaybetmez, ikinci kez de almaz. */
const VICTORY = { wave: 0.75, boss: 1.05 };
function beginVictory(sec, done) {
  game.victoryT = sec; game.victoryDone = done;
  releaseAttacks(); // yürüme sürer: tuş basılı, parmak joystickte kalabilir
  for (const k of ['projectiles', 'hazards', 'clones', 'activeTraps', 'trapTimers']) game[k] = [];
  game.freezeTimer = 0; player.burnT = player.warpT = player.slowT = 0;
  const m = game.mirrorBot;
  if (!m) return;
  const { fx, fx2 } = SKINS[m.skinId];
  m.marks = []; m.st = 'space'; m.swing = m.spinT = m.move = 0;
  burst(game.fx, P.SHARD, m.x, m.y, fx, 18, 320, 0.7, 9); addFx(m.x, m.y, fx2, 16, 260);
  ring(game.fx, m.x, m.y, 14, 170, 0.5, '#c9b6ff');
}
const VICTORY_TIMERS = ['swingDur', 'spinT', 'invuln', 'kbT'];
/* Yürüme, efektler ve yarım kalan savuruşun pozu. Sayaç gerçek süreyle azalır, duraklatınca durur. */
function stepVictory(dt, real) {
  for (const k of VICTORY_TIMERS) if (player[k] > 0) player[k] -= dt;
  updatePlayer(dt);
  updateEffects(real);
  if ((game.victoryT -= real) > 0) return;
  const done = game.victoryDone;
  game.victoryT = 0; game.victoryDone = null;
  done();
}

function winStage() {
  settleClear();
  beginVictory(bossOf(game.stage) ? VICTORY.boss : VICTORY.wave, showClear);
}
/* Bölümün ödülü ve ilerlemesi: son rakip düştüğü an. */
function settleClear() {
  ensureDailyReset();
  const { stage } = game;
  const bonus = Math.round((34 + stage * 9) * goldMult());
  game.lastClearBonus = bonus; game.doubledThisClear = false;
  game.earnedGold += bonus; save.gold += bonus;
  save.quests.stages = (save.quests.stages || 0) + 1;
  const firstClear = stage === save.maxStage;
  if (firstClear && stage < MAX_STAGE) save.maxStage = stage + 1;
  /* Bossun ilk kesimi: ayrı satırda gösterilir, reklamla katlanan bölüm bonusuna girmez. */
  game.firstClearGold = save.bossFirstCleared[stage] ? 0 : BOSS_FIRST_CLEAR[stage] || 0;
  if (game.firstClearGold) { save.bossFirstCleared[stage] = true; save.gold += game.firstClearGold; }
  if (firstClear && MIRROR_LEVELS.includes(stage) && !save.snapshots[stage]) {
    save.snapshots[stage] = { dmgLv: save.forge.dmg, hpLv: save.forge.hp, skinId: save.skinId };
  }
  noteWin();
  game.offer = drawOffer();
  persist(true);
  checkpointClear();
}
function showClear() {
  clearInputs(); calmMoment();
  game.mode = 'upgrade';
  ui.hideBattle();
  ui.showStageClear(clearChoices());
}

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawOffer() { return shuffled(openRunCards()).slice(0, 3).map(c => c.id); }

/* Normal bölüm sonu seçenekleri: 3 koşu kartı; hepsi dolduysa (veya sıralamalı tavan dolduysa) altın veya iyileşme yedeği. */
function runCardChoices(next) {
  const buffs = game.runBuffs, open = openRunCards();
  if (open.length > 0) {
    if (!open.some(c => game.offer.includes(c.id))) game.offer = drawOffer();
    return game.offer.map(id => open.find(c => c.id === id)).filter(Boolean).map(c => ({
      title: c.title, desc: `${c.desc} (Kademe ${c.level}/${c.max})`,
      pick() { applyRunCard(c); next(); }
    }));
  }
  const gold = Math.round(game.lastClearBonus * SPARE_GOLD_RATIO);
  return [
    {
      title: '🪙 Ganimet Kesesi', desc: `Hemen +${gold} 🪙 kazanırsın.`,
      pick() { save.gold += gold; next(); } // startStage kaydeder
    },
    {
      title: '💚 Şifa Molası',
      desc: `Sonraki bölümün 2. dalgasına tam canla girersin (normalde %${WAVE_HEAL * 100} can yenilenir).`,
      pick() { buffs.restStage = game.stage + 1; next(); }
    }
  ];
}

/* ==================== KOŞU KAYDI ==================== */
/* Koşu her dalga başında, duraklatınca ve bölüm sonunda yazılır; savaş içinde kare başına yazılmaz. Can da saklanır:
 * çıkıp dönmek yarım kalan savaşı tam canla baştan başlatmaz. */
export function checkpoint() {
  if (game.isMirror || isSandbox() || game.rankedMode || game.victoryT > 0 || player.hp <= 0) return true;
  if (runCardCount() === 0) { clearRun(); return true; }
  return saveRun({
    stage: game.stage, buffs: game.runBuffs, wave: game.wave, hp: player.hp / player.maxHp, shield: Math.round(player.shield),
    revived: game.revivedThisStage, breath: game.breathUsed
  });
}
/* Bölüm bitti, seçim ekranı bekliyor. offer null: kart değil kalıcı ustalık veya ulti seçilecek. */
function checkpointClear() {
  if (game.rankedMode) return false;
  const { stage } = game;
  return saveRun({
    stage: Math.min(MAX_STAGE, stage + 1), buffs: game.runBuffs, open: stage, offer: permanentPick(stage) ? null : game.offer,
    bonus: game.lastClearBonus, earned: game.earnedGold, first: game.firstClearGold, doubled: game.doubledThisClear
  });
}
const permanentPick = stage => (stage === ULT_STAGE && isUltPending()) || (MASTERY_MILESTONES.includes(stage) && pendingMasteries() > 0);

/* Lobideki "Koşuya Devam Et": bölüm sonu ekranı açıkken çıkıldıysa oraya, değilse sıradaki savaşa döner. */
export function resumeRun() {
  const run = readRun();
  if (!run) return false;
  resetCombatState();
  game.rankedMode = false;
  game.runBuffs = run.buffs;
  /* Ustalığını veya ultisini lobide seçtiyse seçim ekranı atlanır; onun yerine fazladan kart gelmez. */
  if (!run.open || (run.offer === null && run.open < MAX_STAGE && !permanentPick(run.open))) {
    startStage(run.stage, false, run.wave, run.open ? null : run);
    return true;
  }
  game.stage = run.open; game.wave = WAVES_PER_STAGE; game.offer = run.offer || [];
  game.lastClearBonus = run.bonus; game.earnedGold = run.earned; game.firstClearGold = run.first; game.doubledThisClear = run.doubled;
  showClear();
  return true;
}

/* Bölüm sonu ekranının içeriği: başlık, açıklama ve seçilebilir kartlar. */
export function clearChoices() {
  const { stage, earnedGold } = game;
  const next = () => startStage(stage + 1, false);
  const saved = `Bölüm Altını: +${earnedGold} 🪙 (Kaydedildi).`;

  if (stage === ULT_STAGE && isUltPending()) {
    return {
      title: `🌟 ${ULT_STAGE}. BÖLÜM — 4. EFSANEVİ YETENEK SEÇ!`,
      sub: `${saved} Kalıcı Ultini seç:`,
      choices: ULTS.map(u => ({
        title: u.name, desc: `${u.desc} (${u.cd}sn)`,
        pick() { pickUlt(u.id); next(); }
      }))
    };
  }

  if (MASTERY_MILESTONES.includes(stage) && pendingMasteries() > 0) {
    return {
      title: `🌟 ${stage}. BÖLÜM — KALICI USTALIK SEÇ!`,
      sub: `${saved} Kalıcı ustalığını seç:`,
      choices: masteryChoices().map(m => ({
        title: m.name, desc: m.desc,
        pick() { pickMastery(m.id); next(); }
      }))
    };
  }

  if (stage === MAX_STAGE) {
    return {
      title: `👑 ${MAX_STAGE}. BÖLÜM FİNAL ZAFERİ!`,
      sub: `Ebedi Kolezyum İlahı'nı yendin! Toplam Ganimet: +${earnedGold} 🪙`,
      choices: [
        {
          title: '🌌 Gerçek Ayna Düellosu',
          desc: save.pvpUnlocked
            ? 'Güncel gücünü, kostümünü ve ultini taşıyan aynanla tekrar savaş.'
            : 'Güncel gücünü, kostümünü ve ultini taşıyan aynayı yen, Online PvP\'yi aç!',
          endsRun: true, // kartlar düelloya taşınmaz: arayüz önce sorar
          pick() { startMirror(TRUE_MIRROR.level, TRUE_MIRROR.tier); }
        },
        {
          title: `🔁 ${MAX_STAGE}. Bölümü Tekrar Oyna`,
          desc: 'Altın biriktirmek için final boss\'unu tekrar dene.',
          pick() { startStage(MAX_STAGE, false); }
        }
      ]
    };
  }

  const title = `🏆 BÖLÜM ${stage} TAMAMLANDI!`;
  /* Bölge finali: seçilen kart burada yalnızca işlenir; yola devam etmeyi veya Demirci'ye uğramayı oyuncu ayrıca seçer. */
  if (FORGE_STOPS.includes(stage)) {
    return {
      title, sub: `${saved} 1 kart seç, sonra yola devam et veya Demirci'ye uğra:`,
      choices: runCardChoices(() => { persist(true); if (!game.rankedMode) saveRun({ stage: stage + 1, buffs: game.runBuffs }); }),
      stop: { stage: stage + 1, go: next }
    };
  }
  return {
    title, sub: `Kazanılan Altın: +${earnedGold} 🪙 (Kaydedildi). Sonraki bölüm için 1 kart seç:`,
    choices: runCardChoices(next)
  };
}

/* ==================== DURAKLATMA / BİTİŞ ==================== */
function openEnd(title, desc, isPause, next = null) {
  clearInputs(); calmMoment();
  game.mode = isPause ? 'paused' : 'ended';
  ui.hideBattle();
  ui.showEnd({
    title, desc, isPause, next,
    canRevive: !isPause && !game.isMirror && !game.rankedMode && !game.revivedThisStage && player.hp <= 0
  });
}

export function resumeBattle() {
  if (game.mode !== 'paused') return;
  game.mode = game.isMirror ? 'mirror' : 'playing';
  ui.showBattle();
}

export function pauseBattle() {
  if (!isActive()) return;
  persist(false);
  checkpoint();
  openEnd('⏸ DURAKLATILDI', `${game.isMirror ? 'Ayna Düellosu' : `Bölüm ${game.stage}`} • İlerlemen güvende.${resolveNote()}`, true);
}

/* Ayarlar açılırken: duraklatır ama duraklatma ekranını göstermez. */
export function pauseForMenu() {
  if (!isActive()) return;
  persist(false); checkpoint();
  clearInputs(); calmMoment();
  game.mode = 'paused';
  ui.hideBattle();
}

function togglePause() {
  if (game.adRunning) return;
  if (isActive()) pauseBattle(); else resumeBattle();
}

export function retry() {
  if (game.mode === 'paused') resumeBattle();
  else if (game.isMirror) startMirror(game.mirrorLvl, game.mirrorTierIdx, game.mirrorLook, { ranked: game.rankedMode });
  else startStage(game.stage, true);
}

export function leaveBattle() {
  resetCombatState();
  game.rankedMode = false;
  game.mode = 'lobby';
  ui.hideBattle();
}
export function goToLobby() { leaveBattle(); ui.showLobby(); }

export function revive() {
  if (game.mode !== 'ended' || game.isMirror || game.rankedMode || game.revivedThisStage || !useAd('revive')) return;
  game.revivedThisStage = true;
  undoLoss(); // deneme sürüyor
  player.hp = Math.round(player.maxHp * 0.65);
  player.invuln = 2.0;
  camera.x = player.x; camera.y = player.y;
  game.mode = 'playing';
  persist(false); checkpoint();
  ui.showBattle();
  addFloat(player.x, player.y - 30, '✨ CANLANDIN!', '#3cd070', true);
  ring(game.fx, player.x, player.y, 10, 130, 0.5, '#8dffb5');
}

export function doubleClearGold() {
  if (game.mode !== 'upgrade' || game.rankedMode || game.doubledThisClear || !useAd('double')) return;
  game.doubledThisClear = true;
  save.gold += game.lastClearBonus;
  game.earnedGold += game.lastClearBonus;
  persist(true);
  checkpointClear();
}

/* ==================== ADMIN ARAÇLARI ==================== */
/* Savaş sürerken demirci/kart değişirse can sınırı hemen güncellenir. */
export function refreshPlayerStats() {
  const next = maxHp(), gained = Math.max(0, next - player.maxHp);
  player.maxHp = next;
  player.hp = Math.min(next, player.hp + gained);
}
/* Aşağıdaki üç araç yalnızca sandbox açıkken çalışır; gerçek koşuya karışmaz.
 * Kart üst sınırına ulaştıysa false döner. */
export function addRunCard(id) {
  const card = isSandbox() && openRunCards().find(c => c.id === id);
  if (!card) return false;
  const shieldBefore = game.runBuffs.bonusShield;
  if (!applyRunCard(card)) return false;
  if (game.mode !== 'lobby') {
    player.shield += game.runBuffs.bonusShield - shieldBefore;
    refreshPlayerStats();
  }
  return true;
}
export function clearRunCards() { if (!isSandbox()) return; game.runBuffs = freshRunBuffs(); refreshPlayerStats(); }
/* Yalnızca duraklatılmış savaşta: tuzak, devam edilince uyarısıyla birlikte başlar. */
export function springTrap(id) {
  const trap = TRAPS.find(t => t.id === id);
  if (!trap || !isSandbox() || game.mode !== 'paused') return false;
  triggerTrap(trap);
  return true;
}

/* ==================== GÜNCELLEME ==================== */
/* Hit-stop sırasında dünya neredeyse durur; borç ardından hafif hızlı akışla kapanır. Böylece düşman, tuzak ve
 * yetenek süreleri toplamda kısalmaz veya uzamaz. */
function worldStep(dt) {
  if (game.hitStop > 0) {
    const held = Math.min(dt, game.hitStop) * 0.9;
    game.hitStop -= dt; game.timeDebt += held;
    return dt - held;
  }
  const repay = Math.min(game.timeDebt, dt * 0.25);
  game.timeDebt -= repay;
  return dt + repay;
}

const WORLD_TIMERS = ['swingDur', 'slowT', 'spinT', 'invuln', 'kbT', 'warpT'], COOLDOWNS = ['dashCd', 'spinCd', 'ultCd'];
/* real: gerçek süre. Saldırı ve yetenek beklemeleri hit-stop'ta da işler; basılan tuş hiçbir zaman yutulmaz. */
function tickTimers(dt, real) {
  player.sinceSwing += real;
  for (const k of WORLD_TIMERS) if (player[k] > 0) player[k] -= dt;
  /* Eksi artan aynı karedeki veya hemen sonraki savuruşa sayılır: saldırı hızı 30, 60 ve 120 Hz'de aynı kalır. Kullanılmazsa silinir. */
  player.atkTimer = player.atkTimer > 0 ? player.atkTimer - real : 0;
  if (player.leech < LIFESTEAL.pool) player.leech = Math.min(LIFESTEAL.pool, player.leech + LIFESTEAL.perSec * dt);
  for (const k of COOLDOWNS) if (player[k] > 0) player[k] = cheat('noCd') ? 0 : Math.max(0, player[k] - real);
  /* 3'lü kombo: süre içinde yeni vuruş gelmezse zincir baştan başlar. */
  if (player.comboReset > 0) {
    player.comboReset -= real;
    if (player.comboReset <= 0) { player.comboReset = 0; player.combo = 0; }
  }
  if (game.freezeTimer > 0) game.freezeTimer -= dt;
  if (game.comboT > 0) { game.comboT -= dt; if (game.comboT <= 0) game.combo = 0; }
  if (save.forge.regen > 0 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + save.forge.regen * 0.6 * dt);
  }
}

function updatePlayer(dt) {
  let mx = 0, my = 0;
  if (keys.KeyW || keys.ArrowUp) my -= 1;
  if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1;
  if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (joy.active) { mx = joy.dx; my = joy.dy; }

  if (player.dashT > 0) {
    player.dashT -= dt;
    player.x += player.dashVx * dt; player.y += player.dashVy * dt;
    player.move = 1;
    dashTrail(game.fx, skin().id, skinLevel(), player.x, player.y, player.dashA, 0.5);
    leaveGhost(dt);
    onDashMove();
    if (player.dashT <= 0) {
      onDashEnd();
      if (save.masteries.includes('dash_nova')) {
        addFx(player.x, player.y, skin().fx2, 12, 220);
        ring(game.fx, player.x, player.y, 12, 125, 0.25, skin().fx2);
        swingHits = 0;
        for (const en of game.enemies) if (within(en, player, 125)) landHit(en, dmg() * 1.1);
        if (game.mirrorBot && within(game.mirrorBot, player, 125)) landHit(game.mirrorBot, dmg() * 1.1);
      }
    }
  } else {
    const m = Math.hypot(mx, my);
    if (m > 0.05) {
      const nx = mx / Math.max(1, m), ny = my / Math.max(1, m), s = spd();
      player.vx = nx * s; player.vy = ny * s;
      player.x += player.vx * dt; player.y += player.vy * dt;
      if (player.swingDur <= 0) player.angle = Math.atan2(ny, nx);
      player.walk += dt * 13;
    } else { player.vx = 0; player.vy = 0; }
    player.move += ((m > 0.05 ? 1 : 0) - player.move) * Math.min(1, dt * 12);
    if (player.kbT > 0) { player.x += player.kbVx * dt; player.y += player.kbVy * dt; }
  }
  player.x = clampX(player.x); player.y = clampY(player.y);
  camera.x += (player.x - camera.x) * Math.min(1, dt * 8);
  camera.y += (player.y - camera.y) * Math.min(1, dt * 8);
}

/* Atılma sırasında geride kalan gölge kopyalar. */
let nextGhost = 0;
function leaveGhost(dt) {
  player.ghostT -= dt;
  if (player.ghostT > 0) return;
  player.ghostT = 0.028;
  const g = game.ghosts[nextGhost = (nextGhost + 1) % game.ghosts.length];
  g.x = player.x; g.y = player.y; g.angle = player.dashA; g.walk = player.walk; g.life = 0.3;
}

function updateClones(dt) {
  if (!game.clones.length) return;
  let target = game.mirrorBot || nearestEnemy(player, 650); // hepsi oyuncuya en yakın rakibe gider: yalnızca o ölünce yeniden aranır
  for (let i = game.clones.length - 1; i >= 0; i--) {
    const cl = game.clones[i];
    cl.life -= dt; cl.cd -= dt;
    if (target && target.hp <= 0 && target !== game.mirrorBot) target = nearestEnemy(player, 650);
    if (target) {
      const a = Math.atan2(target.y - cl.y, target.x - cl.x);
      cl.angle = a;
      cl.x += Math.cos(a) * 260 * dt; cl.y += Math.sin(a) * 260 * dt;
      if (cl.cd <= 0 && within(target, cl, 54)) {
        cl.cd = 0.45; swingHits = 0;
        landHit(target, dmg() * (target === game.mirrorBot ? 0.6 : 0.7));
      }
    }
    if (cl.life <= 0) game.clones.splice(i, 1);
  }
}

function updateSpawns(dt) {
  for (let i = game.spawnQueue.length - 1; i >= 0; i--) {
    const q = game.spawnQueue[i];
    q.t -= dt;
    if (q.t <= 0) { spawnEnemy(q); game.spawnQueue.splice(i, 1); }
  }
}

function updateProjectiles(dt) {
  const bot = game.mirrorBot;
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    if (p.life <= 0) { game.projectiles.splice(i, 1); continue; } // bu karede bir yaprak bıçak kesti
    if (!p.fromPlayer && game.freezeTimer > 0) continue; // donmuş mermi durur ve değince zarar vermez
    if (p.seeker) steerBlade(p, dt);
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.seeker) {
      if (p.target && p.target.hp > 0 && within(p.target, p, p.target.r + p.r)) {
        strike(p.target, p.dmg, '#b6ffcf');
        impact(game.fx, 3, skinLevel(3), p.x, p.y, Math.atan2(p.vy, p.vx), false, 0.6);
        bladePassed(p);
      }
    } else if (p.fromPlayer) {
      for (const en of game.enemies) {
        if (!within(en, p, en.r + p.r) || p.hitSet.has(en)) continue;
        p.hitSet.add(en);
        swingHits = 0; landHit(en, p.dmg);
      }
      if (bot && within(bot, p, bot.r + p.r) && !p.hitSet.has(bot)) {
        p.hitSet.add(bot);
        swingHits = 0; landHit(bot, p.dmg);
      }
    } else if (within(player, p, player.r + p.r)) {
      hurtPlayer(p.dmg); p.life = 0;
      if (!isActive()) return;
    }
    if (p.life <= 0 || p.x < 40 || p.x > ARENA_W - 40 || p.y < 40 || p.y > ARENA_H - 40) game.projectiles.splice(i, 1);
  }
}

/* Süresi bitenleri yerinde ayıklar: her karede yeni dizi üretilmez. */
function expire(list, dt) {
  let n = 0;
  for (const x of list) if ((x.life -= dt) > 0) list[n++] = x;
  list.length = n;
}
function updateEffects(dt) {
  expire(game.slashes, dt); expire(game.bolts, dt); expire(game.floats, dt);
  for (const f of game.floats) f.y -= 36 * dt;
  for (const g of game.ghosts) if (g.life > 0) g.life -= dt;
  game.fx.update(dt);
}

const WORLD_STEPS = [updateMirrorBot, updateSpawns, updateTraps, updateEnemies, updateProjectiles];
function update(real) {
  const gp = gfxProfile(), dt = isActive() ? worldStep(real) : real;
  game.ambient += dt;
  game.fx.tune(gp.maxParticles, gp.pMult, !gp.trim);
  for (let i = 0; i < gp.motes; i++) {
    const em = embers[i];
    em.y -= em.s * dt;
    if (em.y < 30) { em.y = ARENA_H - 30; em.x = Math.random() * ARENA_W; }
  }
  if (game.shakeT > 0) game.shakeT -= real; // savaş dışında da söner: yenilgi/duraklatma ekranı titremesin
  if (!isActive()) {
    if (game.mode !== 'paused' && game.mode !== 'intro') { // savaş sürecekse kamera sabit kalır, devam edince zıplamaz
      updateEffects(dt);
      camera.x = ARENA_W / 2 + Math.cos(game.ambient * 0.22) * 180;
      camera.y = ARENA_H / 2 + Math.sin(game.ambient * 0.18) * 110;
    }
    return;
  }

  if (game.victoryT > 0) { stepVictory(dt, real); return; }
  tickTimers(dt, real);
  repeatAttack(real);
  updatePlayer(dt);
  updateClones(dt);
  updatePassives(dt);
  /* Aşağıdaki adımların her biri savaşı bitirebilir. */
  for (const step of WORLD_STEPS) {
    step(dt);
    if (!canAct()) return;
  }
  updateEffects(real); // kıvılcımlar hit-stop'ta donmaz, darbe canlı kalır

  if (!game.isMirror && game.enemies.length === 0 && game.spawnQueue.length === 0) {
    if (game.wave < WAVES_PER_STAGE) startNextWave(); else winStage();
  }
}

let lastT = 0;
function loop(now) {
  try {
    const dt = clamp((now - lastT) / 1000, 0, 0.05);
    if (isActive()) guardPace(now - lastT);
    lastT = now;
    update(dt);
    if (isActive()) ui.frame(); else ui.idle(dt);
    render();
  } catch (err) { console.error('Döngü hatası:', err); resetCanvas(); }
  requestAnimationFrame(loop);
}
export function startLoop() {
  lastT = performance.now();
  requestAnimationFrame(loop);
}
