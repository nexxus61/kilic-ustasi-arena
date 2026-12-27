/* ============================================================================
 * game.js — Oyun döngüsü, dövüş, yapay zekâ, tuzaklar, bölüm akışı ve
 * klavye/fare/dokunmatik kontroller.
 * ui.js'i import ETMEZ (döngüsel bağımlılık olmasın diye); arayüz, bindUi() ile
 * kendi geri çağrılarını kaydeder.
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, MAX_STAGE, WAVES_PER_STAGE, ENEMIES, ULTS, CRIT_ARC, AI_TUNING,
  MASTERY_MILESTONES, ULT_STAGE, MIRROR_LEVELS, TRUE_MIRROR, SPIN_RADIUS, SLOW_FACTOR, FREEZE_ATK_SPEED,
  RUN_CARDS, CRIT_CAP, CRIT_CARD_STEP, SPARE_GOLD_RATIO, TRAPS, lungeLength, mirrorKey, mirrorReward, trapsAt
} from './data.js';
import {
  save, persist, persistThrottled, ensureDailyReset, game, player, camera, embers, isActive,
  pendingMasteries, masteryChoices, pickMastery, isUltPending, pickUlt,
  freshRunBuffs, skin, cdr, maxHp, dmg, spd, critChance, goldMult, waveShield, gfxProfile, isSandbox, cheat
} from './state.js';
import { ensureAudio, tone } from './audio.js';
import { canvas, render } from './renderer.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampX = (x, pad = 66) => clamp(x, pad, ARENA_W - pad);
const clampY = (y, pad = 66) => clamp(y, pad, ARENA_H - pad);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ==================== ARAYÜZ KANCALARI ==================== */
const ui = {
  showBattle() {},      // HUD + kontroller görünür, ekranlar gizli
  hideBattle() {},      // HUD + kontroller gizli
  showLobby() {},
  showStageClear() {},
  showEnd() {},         // { title, desc, isPause, canRevive }
  ftueDone() {},
  frame() {}            // her karede (HUD güncellemesi)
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
function releaseKeys() { for (const k in keys) keys[k] = false; }
function clearInputs() { releaseKeys(); releaseJoystick(); }

/* Her basış tam bir kez çalışır (basılı tutup bırakmak ikinci kez tetiklemez). */
function bindActionButton(id, fn) {
  const el = document.getElementById(id);
  const fire = () => {
    if (game.adRunning) return;
    ensureAudio(); fn();
  };
  el.addEventListener('pointerdown', e => { if (e.button === 0) fire(); });
  /* Parmak kalkınca üretilen sahte tıklamayı, çift dokunuş yakınlaştırmasını ve uzun basış menüsünü engeller. */
  el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  /* detail === 0: fare/dokunmatik değil, klavye veya erişilebilirlik aracıyla etkinleştirme. */
  el.addEventListener('click', e => { if (e.detail === 0) fire(); });
}

function clickAttack(e) {
  ensureAudio();
  if (!game.adRunning && e.button === 0) doAttack();
}

export function initInput() {
  window.addEventListener('blur', clearInputs);
  window.addEventListener('orientationchange', releaseJoystick); // eski merkez yeni ekranda geçersiz
  window.addEventListener('keydown', e => {
    /* Yalnızca fiziksel tuş konumu: harfe bakılsaydı F klavyede sağa yürümek (KeyD = "e") kasırga açardı. */
    const code = e.code;
    keys[code] = true;
    if (game.adRunning) return;
    if (code === 'Escape') { if (!e.repeat) togglePause(); return; }
    if (!isActive()) return;
    if (code === 'Space') { e.preventDefault(); doAttack(); }
    else if (code === 'ShiftLeft' || code === 'ShiftRight') doDash();
    else if (code === 'KeyE') doSpin();
    else if (code === 'KeyQ') doUlt();
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.key === 'Meta') releaseKeys(); // macOS, Cmd basılıyken bırakılan tuşların keyup'ını göndermez
    /* Son tıklanan araç düğmesi odakta kaldıysa Boşluk onu da tetiklemesin. */
    if (e.code === 'Space' && isActive()) e.preventDefault();
  });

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

  bindActionButton('btnAttack', doAttack);
  bindActionButton('btnDash', doDash);
  bindActionButton('btnSpin', doSpin);
  bindActionButton('btnUlt', doUlt);
  bindActionButton('pauseBtn', togglePause);
}

/* ==================== EFEKT YARDIMCILARI ==================== */
function nearestEnemy(from, maxD, skip = null) {
  let best = null, bd = maxD;
  for (const en of game.enemies) {
    if (en.hp <= 0 || (skip && skip.has(en))) continue;
    const d = dist(en, from);
    if (d < bd) { bd = d; best = en; }
  }
  return best;
}
function addFx(x, y, col, n = 8, speed = 180) {
  const gp = gfxProfile();
  const count = Math.max(1, Math.round(n * gp.pMult));
  for (let i = 0; i < count; i++) {
    if (game.particles.length >= gp.maxParticles) game.particles.shift();
    const a = Math.random() * TAU, s = (0.3 + Math.random() * 0.8) * speed;
    game.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.35, maxLife: 0.35, col, r: 2.5 + Math.random() * 3
    });
  }
}
function addFloat(x, y, txt, col = '#fff') {
  if (game.floats.length >= 28) game.floats.shift();
  game.floats.push({ x, y, txt, col, life: 0.75 });
}
/* col2: kesiğin ortasındaki ikinci renk (kostümün fx2 rengi); verilmezse tek renk çizilir. */
function addSlash(x, y, angle, arc, reach, life, col, glow, col2 = null) {
  game.slashes.push({ x, y, angle, arc, reach, life, maxLife: life, col, glow, col2 });
}
function shake(t, mag) { game.shakeT = t; game.shakeMag = mag; }

/* İki nokta arasında kırıklı şimşek çizgisi üretir. */
function addBolt(a, b, col = '#48d1ff') {
  if (game.bolts.length >= 24) game.bolts.shift();
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const segs = Math.max(4, Math.round(len / 26)), nx = -dy / len, ny = dx / len;
  const pts = [[a.x, a.y]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs, off = (Math.random() - 0.5) * 30;
    pts.push([a.x + dx * t + nx * off, a.y + dy * t + ny * off]);
  }
  pts.push([b.x, b.y]);
  game.bolts.push({ pts, col, life: 0.26, maxLife: 0.26 });
}

/* ==================== DÖVÜŞ ==================== */
function bumpCombo() {
  game.combo++; game.comboT = 2.6;
  if (game.combo > (save.quests.combo || 0)) save.quests.combo = game.combo;
}
function lifestealOnCrit(isCrit) {
  if (isCrit && save.masteries.includes('lifesteal')) {
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.04);
  }
}

function checkFtueProgress() {
  if (save.ftueDone) return;
  game.ftueHits++;
  if (game.ftueHits >= 3) {
    save.ftueDone = true;
    save.gold += 100;
    ui.ftueDone();
    addFloat(player.x, player.y - 36, '+100 🪙 İLK KOMBO!', '#ffe89e');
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

/* Vuruş işlediyse true döner. */
function hitEnemy(en, raw) {
  if (en.hp <= 0) return false; // aynı karede zincir veya başka bir vuruşla ölmüş olabilir
  const isCrit = Math.random() < critChance();
  const full = raw * (isCrit ? 2 : 1);
  const val = damageEnemy(en, full);
  if (save.runes.includes('frost_ring')) en.slow = 2.0;
  if (save.runes.includes('flame_edge')) en.hp -= Math.round(val * 0.15);
  lifestealOnCrit(isCrit);
  if (isCrit && save.runes.includes('crit_arc')) chainLightning(en, full);
  addFx(en.x, en.y, isCrit ? '#ffe89e' : skin().fx, isCrit ? 11 : 6, 170);
  addFloat(en.x, en.y - en.r - 6, isCrit ? `💥${val}` : `${val}`, isCrit ? '#ffe89e' : '#fff');
  tone(isCrit ? 430 : 180, 0.1, 'triangle', 0.06, -70);
  bumpCombo();
  return true;
}

/* Vuruş işlediyse true döner. */
function hitMirrorBot(raw) {
  const bot = game.mirrorBot;
  if (!bot || bot.hp <= 0) return false;
  const isCrit = Math.random() < critChance();
  const val = Math.max(1, cheat('oneHit') ? bot.hp : Math.round(raw * (isCrit ? 2 : 1)));
  bot.hp -= val; bot.flash = 0.14;
  if (save.runes.includes('frost_ring')) bot.slow = 2.0;
  if (save.runes.includes('flame_edge')) bot.hp -= Math.round(val * 0.15);
  lifestealOnCrit(isCrit);
  addFx(bot.x, bot.y, isCrit ? '#ffe89e' : skin().fx, isCrit ? 12 : 8, 190);
  addFloat(bot.x, bot.y - 26, isCrit ? `💥${val}` : `-${val}`, isCrit ? '#ffe89e' : '#fff');
  tone(isCrit ? 430 : 190, 0.1, 'triangle', 0.06, -70);
  bumpCombo();
  return true;
}

/* Vuruş gerçekten işlediyse true döner (dokunulmazlıkta false). */
function hurtPlayer(amt) {
  if (player.invuln > 0 || !isActive() || cheat('god')) return false;
  let rem = Math.round(amt);
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, rem);
    player.shield -= absorbed; rem -= absorbed;
    if (rem <= 0) addFloat(player.x, player.y - 26, `🛡️-${absorbed}`, '#9ecbff');
  }
  player.invuln = 0.42; shake(0.16, 6.5);
  if (rem > 0) {
    player.hp -= rem;
    addFloat(player.x, player.y - 26, `-${rem}`, '#ff6b6b');
    tone(120, 0.16, 'sawtooth', 0.08, -45);
  } else {
    tone(300, 0.1, 'square', 0.04, -80);
  }
  if (player.hp <= 0) {
    player.hp = 0; persist(false);
    if (game.isMirror) openEnd('🪞 YENİLDİN!', 'Gölge hâlin seni alt etti. Taktiklerini değiştirip tekrar dene.', false);
    else openEnd('💀 YENİLDİN!', `${game.stage}. bölümde düştün. Kazandığın +${game.earnedGold} 🪙 kasana kaydedildi!`, false);
  }
  return true;
}

function doAttack() {
  if (!isActive() || player.atkTimer > 0) return;
  const bot = game.mirrorBot;
  const near = bot || nearestEnemy(player, 320);
  if (near) player.angle = Math.atan2(near.y - player.y, near.x - player.x);
  player.combo = (player.combo % 3) + 1;
  player.comboReset = 1.05;
  const finisher = player.combo === 3;
  player.atkTimer = (finisher ? 0.32 : 0.21) / (game.freezeTimer > 0 ? FREEZE_ATK_SPEED : 1);
  player.swingDur = 0.20;
  const arc = (finisher ? 2.15 : 1.55) * game.runBuffs.wide;
  const dir = player.combo === 2 ? -1 : 1;
  player.swingStart = player.angle - (arc / 2) * dir;
  player.swingEnd = player.angle + (arc / 2) * dir;
  player.x = clampX(player.x + Math.cos(player.angle) * 14, 70);
  player.y = clampY(player.y + Math.sin(player.angle) * 14, 70);

  const sk = skin();
  const reach = (finisher ? 115 : 96) * game.runBuffs.wide;
  addSlash(player.x, player.y, player.angle, arc, reach, 0.22, sk.fx, sk.glow, sk.fx2);
  if (finisher && sk.finisherBolt) addFinisherBolt(near, reach, sk);
  tone(220 + player.combo * 60, 0.12, 'triangle', 0.08, -90);
  save.dna.attacks++;
  checkFtueProgress();

  let landed = false;
  const base = dmg() * (finisher ? 1.55 : 1.0);
  for (const en of game.enemies) {
    const d = dist(en, player);
    if (d > reach + en.r) continue;
    let diff = Math.atan2(en.y - player.y, en.x - player.x) - player.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    if ((Math.abs(diff) <= arc * 0.6 || d < en.r + 24) && hitEnemy(en, base)) landed = true;
  }
  if (bot && dist(bot, player) <= reach + bot.r && hitMirrorBot(base)) landed = true;
  /* Kan Yakutu: boşa sallanan kılıç sayılmaz; aynı savuruşta kaç rakip vurulursa vurulsun 1 sayılır. */
  if (landed && ++game.hitCount % 8 === 0 && save.runes.includes('vamp_gem')) {
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.06));
    addFloat(player.x, player.y - 28, '+Can', '#3cd070');
  }
  if (finisher && save.masteries.includes('sword_wave')) {
    game.projectiles.push({
      fromPlayer: true, x: player.x, y: player.y,
      vx: Math.cos(player.angle) * 540, vy: Math.sin(player.angle) * 540,
      r: 17, dmg: base * 0.75, life: 0.85, col: sk.fx, hitSet: new Set() // delici: her hedefe bir kez vurur
    });
  }
}

/* Fırtına Şövalyesi'nin 3. darbesi: menzildeki hedefe, yoksa kesiğin ucuna inen şimşek. Hasar vermez. */
function addFinisherBolt(target, reach, sk) {
  const hit = target && dist(target, player) <= reach + target.r ? target : {
    x: player.x + Math.cos(player.angle) * reach * 0.8, y: player.y + Math.sin(player.angle) * reach * 0.8
  };
  addBolt({ x: hit.x + (Math.random() - 0.5) * 120, y: hit.y - 320 }, hit, sk.fx2);
  addFx(hit.x, hit.y, sk.fx2, 10, 220);
}

function doDash() {
  if (!isActive() || player.dashCd > 0) return;
  player.dashCd = 2.3 * cdr(); player.dashT = 0.17; player.kbT = 0;
  player.invuln = Math.max(player.invuln, 0.28); // canlanma korumasını kısaltma
  const ang = Math.hypot(player.vx, player.vy) > 10 ? Math.atan2(player.vy, player.vx) : player.angle;
  player.dashVx = Math.cos(ang) * spd() * 2.8; player.dashVy = Math.sin(ang) * spd() * 2.8;
  save.dna.dashes++;
  addFx(player.x, player.y, skin().fx, 9, 170);
  tone(340, 0.13, 'sine', 0.07, 150);
}

/* Çekim Kasırgası: hedefi, oyuncuyla arasındaki mesafenin bir kısmı kadar çeker. */
function pullToPlayer(target) {
  const f = target.ai === 'tank' ? AI_TUNING.tank.pullFactor : 0.35;
  target.x = clampX(target.x + (player.x - target.x) * f);
  target.y = clampY(target.y + (player.y - target.y) * f);
}

function doSpin() {
  if (!isActive() || player.spinCd > 0) return;
  player.spinCd = 6.2 * cdr(); player.spinT = 0.42;
  const sk = skin();
  const hasPull = save.masteries.includes('spin_pull');
  const r = (hasPull ? SPIN_RADIUS.pull : SPIN_RADIUS.base) * game.runBuffs.wide;
  const d = dmg() * 2.1;
  addSlash(player.x, player.y, 0, TAU, r, 0.35, sk.fx, sk.glow + 1, sk.fx2);
  addFx(player.x, player.y, sk.fx2, 18, 260);
  shake(0.18, 6);
  tone(260, 0.28, 'triangle', 0.08, 180);
  save.dna.spins++;
  for (const en of game.enemies) {
    if (dist(en, player) > r + en.r) continue;
    if (hasPull) pullToPlayer(en);
    hitEnemy(en, d);
  }
  const bot = game.mirrorBot;
  if (bot && dist(bot, player) <= r + bot.r) {
    if (hasPull) pullToPlayer(bot);
    hitMirrorBot(d);
  }
}

function doUlt() {
  if (!isActive() || !save.ultId || player.ultCd > 0) return;
  const u = ULTS.find(x => x.id === save.ultId);
  if (!u) return;
  player.ultCd = u.cd * cdr();
  shake(0.3, 10);
  tone(520, 0.3, 'triangle', 0.08, 240);
  if (u.id === 'meteor') {
    addFloat(player.x, player.y - 34, '☄️ KIYAMET METEORU!', '#ffe89e');
    for (const en of game.enemies) { hitEnemy(en, dmg() * 4.4); addFx(en.x, en.y, '#ff6b2b', 12, 240); }
    hitMirrorBot(dmg() * 3.0);
  } else if (u.id === 'freeze') {
    game.freezeTimer = 5.0;
    addFloat(player.x, player.y - 34, '⏳ ZAMAN DONDU!', '#74efff');
    addFx(player.x, player.y, '#74efff', 20, 260);
  } else if (u.id === 'shadow') {
    addFloat(player.x, player.y - 34, '👥 GÖLGE ORDUSU!', '#d8b4fe');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      game.clones.push({ x: player.x + Math.cos(a) * 55, y: player.y + Math.sin(a) * 55, life: 8, cd: 0.25 });
    }
  }
}

/* ==================== TUZAKLAR ==================== */
function triggerTrap(tr) {
  const dmgVal = Math.round(14 + game.stage * 0.42);
  const jitter = range => (Math.random() - 0.5) * range;
  const tx = clampX(player.x + jitter(160), 130), ty = clampY(player.y + jitter(160), 130);
  const base = { dmg: dmgVal, col: tr.col };
  switch (tr.kind) {
    case 'flame':
    case 'laser':
      game.hazards.push({ ...base, kind: tr.kind, y: clampY(player.y, 100), warn: 1.25, active: 0.75 });
      break;
    case 'saw': {
      const a = Math.random() * TAU;
      game.hazards.push({ ...base, kind: 'saw', x: tx, y: ty, rot: 0, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, r: 30, warn: 0.85, active: 4.2 });
      break;
    }
    case 'storm':
    case 'solar':
      for (let i = 0; i < 3; i++) {
        game.hazards.push({
          ...base, kind: 'circle',
          x: clampX(tx + jitter(220), 120), y: clampY(ty + jitter(220), 120),
          r: 78, warn: 1.15 + (tr.kind === 'storm' ? i * 0.24 : 0), active: 0.45 // solar: eşzamanlı
        });
      }
      break;
    case 'quake':
      game.hazards.push({ ...base, kind: 'quake', x: tx, y: ty, r: 24, maxR: 150, warn: 1.0, active: 0.9 });
      break;
    case 'soul':
      game.hazards.push({ ...base, kind: 'soul', x: tx, y: ty, r: 140, minR: 32, warn: 1.1, active: 1.2 });
      break;
    default: {
      const lingering = tr.kind === 'frost' || tr.kind === 'poison' || tr.kind === 'vortex';
      game.hazards.push({
        ...base, kind: 'circle', x: tx, y: ty,
        r: (tr.kind === 'meteor' || tr.kind === 'vortex') ? 105 : 86,
        warn: 1.2, active: lingering ? 2.4 : 0.48,
        pull: tr.kind === 'vortex', slow: tr.kind === 'frost'
      });
    }
  }
}

function updateTraps(dt) {
  if (game.freezeTimer > 0) return; // Zaman Dondurma: sayaçlar durur, donmuş tuzak zarar vermez ve çekmez
  if (!game.isMirror) {
    game.activeTraps.forEach((tr, i) => {
      game.trapTimers[i] -= dt;
      if (game.trapTimers[i] <= 0) { triggerTrap(tr); game.trapTimers[i] = tr.cd; }
    });
  }
  for (let i = game.hazards.length - 1; i >= 0; i--) {
    const h = game.hazards[i];
    if (h.kind === 'saw') h.rot += dt * 12;
    if (h.warn > 0) { h.warn -= dt; continue; }
    h.active -= dt;
    if (h.kind === 'flame' || h.kind === 'laser') {
      if (Math.abs(player.y - h.y) < 32) hurtPlayer(h.dmg);
    } else {
      const d = dist(player, h);
      if (h.kind === 'saw') {
        h.x += h.vx * dt; h.y += h.vy * dt;
        if (h.x < 78 || h.x > ARENA_W - 78) { h.vx *= -1; h.x = clampX(h.x, 78); }
        if (h.y < 78 || h.y > ARENA_H - 78) { h.vy *= -1; h.y = clampY(h.y, 78); }
        if (d < h.r + player.r) hurtPlayer(h.dmg);
      } else if (h.kind === 'quake') {
        h.r = Math.min(h.maxR, h.r + 145 * dt);
        if (Math.abs(d - h.r) < 22) hurtPlayer(h.dmg);
      } else if (h.kind === 'soul') {
        h.r = Math.max(h.minR, h.r - 92 * dt);
        if (d < h.r) hurtPlayer(h.dmg);
      } else {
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
    ai: t.ai, col: t.col, r: t.r, x: q.x, y: q.y, hp, maxHp: hp,
    dmg: Math.round(t.dmg * (1 + stage * 0.042)), spd: t.spd, cd: 1.1 + Math.random(),
    flash: 0, slow: 0, gold: Math.round((t.ai === 'boss' ? 48 : 8) * (1 + stage * 0.1)),
    phase: 'stalk', phaseT: 0, aim: 0,                      // dasher
    stepT: Math.random() * 3,                               // tank
    slamCd: AI_TUNING.boss.slamFirst, slamT: 0              // boss
  });
}

function shootAt(en, angle, speed, r, damage, life, col) {
  game.projectiles.push({
    fromPlayer: false, x: en.x, y: en.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r, dmg: damage, life, col
  });
}
function moveAlong(en, ux, uy, speed, dt) { en.x += ux * speed * dt; en.y += uy * speed * dt; }

/* Her davranış: (düşman, oyuncuya birim yön ux/uy, mesafe d, hız s, geçen süre dt) */
const BEHAVIORS = {
  melee(en, ux, uy, d, s, dt) { moveAlong(en, ux, uy, s, dt); },

  ranged(en, ux, uy, d, s, dt) {
    keepDistance(en, ux, uy, d, s, dt);
    en.cd -= dt;
    if (en.cd <= 0) { en.cd = 2.1; shootAt(en, Math.atan2(uy, ux), 310, 7, en.dmg, 2.5, en.col); }
  },

  mage(en, ux, uy, d, s, dt) {
    keepDistance(en, ux, uy, d, s, dt);
    en.cd -= dt;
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
    if (Math.floor(en.stepT) !== before && d < 420) addFx(en.x, en.y + en.r * 0.7, '#8d7a68', 4, 70);
  },

  /* Yaklaş → nişan al (dur) → kilitli yöne kısa hamle → sersemle. */
  dasher(en, ux, uy, d, s, dt) {
    const t = AI_TUNING.dasher;
    en.phaseT -= dt;
    if (en.phase === 'windup') {
      if (en.phaseT > t.lockAt) en.aim = Math.atan2(uy, ux);
      if (en.phaseT <= 0) {
        en.phase = 'lunge'; en.phaseT = t.lunge;
        addFx(en.x, en.y, en.col, 5, 130);
        tone(300, 0.1, 'sine', 0.035, 160);
      }
    } else if (en.phase === 'lunge') {
      moveAlong(en, Math.cos(en.aim), Math.sin(en.aim), s * t.lungeSpeed, dt);
      if (en.phaseT <= 0) { en.phase = 'recover'; en.phaseT = t.recover; }
    } else if (en.phase === 'recover') {
      moveAlong(en, ux, uy, s * t.recoverSpeed, dt);
      if (en.phaseT <= 0) { en.phase = 'stalk'; en.cd = t.cooldown + Math.random() * 0.6; }
    } else {
      moveAlong(en, ux, uy, s, dt);
      en.cd -= dt;
      if (en.cd <= 0 && d < lungeLength(en) + 50) {
        en.phase = 'windup'; en.phaseT = t.windup; en.aim = Math.atan2(uy, ux);
      }
    }
  },

  /* Mermi halkası + periyodik, önceden işaretlenen yer sarsıntısı. */
  boss(en, ux, uy, d, s, dt) {
    const t = AI_TUNING.boss;
    en.slamCd -= dt;
    if (en.slamT > 0) { // sarsıntıya hazırlanırken yerinde durur
      en.slamT -= dt;
      if (en.slamT <= 0) bossSlam(en, en.r + t.slamReach);
      return;
    }
    moveAlong(en, ux, uy, s, dt);
    en.cd -= dt;
    if (en.slamCd <= 0 && d < t.slamRange) {
      en.slamCd = t.slamCd; en.slamT = t.slamWindup;
      tone(150, 0.4, 'sawtooth', 0.05, 90);
    } else if (en.cd <= 0) {
      en.cd = t.ringCd;
      for (let k = 0; k < 8; k++) shootAt(en, (k / 8) * TAU + game.ambient, 260, 8, en.dmg * 0.85, 2.6, '#ffae42');
    }
  }
};

function keepDistance(en, ux, uy, d, s, dt) {
  if (d > 310) moveAlong(en, ux, uy, s, dt);
  else if (d < 180) moveAlong(en, -ux, -uy, s * 0.55, dt);
}

function bossSlam(en, radius) {
  addSlash(en.x, en.y, 0, TAU, radius / 0.82, 0.38, '#ff8c42', 5);
  addFx(en.x, en.y, '#ff8c42', 22, 420);
  shake(0.32, 11);
  tone(95, 0.35, 'sawtooth', 0.09, -40);
  if (dist(en, player) < radius + player.r * 0.5) hurtPlayer(en.dmg * AI_TUNING.boss.slamDmg);
}

function killEnemy(i) {
  const en = game.enemies[i];
  const g = Math.max(1, Math.round(en.gold * goldMult()));
  game.earnedGold += g; save.gold += g;
  save.quests.kills = (save.quests.kills || 0) + 1;
  addFx(en.x, en.y, en.col, 12, 200);
  game.enemies.splice(i, 1);
  persistThrottled();
}

function updateEnemies(dt) {
  const edt = game.freezeTimer > 0 ? 0 : dt;
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const en = game.enemies[i];
    if (en.flash > 0) en.flash -= dt;
    if (en.slow > 0) en.slow -= dt;
    if (en.hp <= 0) { killEnemy(i); continue; }

    const dx = player.x - en.x, dy = player.y - en.y, d = Math.hypot(dx, dy) || 1;
    const slow = en.slow > 0 ? (en.ai === 'tank' ? AI_TUNING.tank.slowFactor : SLOW_FACTOR) : 1;
    if (edt > 0) BEHAVIORS[en.ai](en, dx / d, dy / d, d, en.spd * slow, edt); // donukken karar da almaz
    en.x = clampX(en.x); en.y = clampY(en.y);

    if (edt > 0 && isActive() && dist(en, player) < en.r + player.r - 2) { // donmuş düşmana değmek zararsız
      const landed = hurtPlayer(en.dmg);
      if (landed && en.ai === 'tank') {
        player.kbT = 0.14;
        player.kbVx = (dx / d) * AI_TUNING.tank.knockback;
        player.kbVy = (dy / d) * AI_TUNING.tank.knockback;
      }
    }
    if (!isActive()) return;
  }
}

/* ==================== AYNA RAKİBİ ==================== */
/* Botun kopyaladığı geliştirmeler. Gerçek Ayna oyuncunun GÜNCEL hâlidir;
 * diğerleri o bölüm ilk tamamlandığında kaydedilen anlık görüntüdür. */
export function mirrorSnapshot(level) {
  if (level === TRUE_MIRROR.level) {
    return { dmgLv: save.forge.dmg, hpLv: save.forge.hp, skinId: save.skinId };
  }
  return save.snapshots[level] || null;
}

function createMirrorBot(level, tierIdx) {
  const isTrue = level === TRUE_MIRROR.level;
  const snap = mirrorSnapshot(level);
  /* Kaydı olmayan (eski) oyuncular için bölüm seviyesinden tahmin edilir. */
  const hpBonus = snap ? snap.hpLv * 18 : level * 3;
  const dmgBonus = snap ? snap.dmgLv * 2.2 : level * 0.35;
  const mult = isTrue ? 2.1 : (0.72 + tierIdx * 0.25);
  const hp = Math.round((155 + level * 7 + hpBonus) * mult);
  return {
    x: ARENA_W / 2 + 220, y: ARENA_H / 2, r: 18, angle: Math.PI, walk: 0,
    hp, maxHp: hp,
    dmg: Math.round((11 + level * 0.45 + dmgBonus) * mult),
    spd: isTrue ? 295 : (195 + tierIdx * 24),
    skinId: snap ? snap.skinId : 6,
    cd: 0.9, spinCd: 4.5, flash: 0, slow: 0
  };
}

function updateMirrorBot(dt) {
  const m = game.mirrorBot;
  if (!m) return;
  const tier = game.mirrorTierIdx;
  if (m.flash > 0) m.flash -= dt;
  if (m.slow > 0) m.slow -= dt;
  if (m.hp <= 0) { winMirror(); return; }
  if (game.freezeTimer > 0) return;

  const dx = player.x - m.x, dy = player.y - m.y, d = Math.hypot(dx, dy) || 1;
  const dodgeBias = save.dna.dashes > save.dna.attacks * 0.25 ? 1.18 : 1.0;
  m.angle = Math.atan2(dy, dx);
  const slow = m.slow > 0 ? SLOW_FACTOR : 1;
  if (d > 66) { moveAlong(m, dx / d, dy / d, m.spd * dodgeBias * slow, dt); m.walk += dt * 12; }
  m.x = clampX(m.x); m.y = clampY(m.y);
  m.cd -= dt; m.spinCd -= dt;
  if (m.spinCd <= 0 && d < 145 && tier >= 2) {
    m.spinCd = Math.max(3.4, 5.5 - tier * 0.4);
    addSlash(m.x, m.y, 0, TAU, 135, 0.32, '#b06cff', 4);
    hurtPlayer(m.dmg * 1.25);
  } else if (m.cd <= 0 && d < 112) {
    m.cd = Math.max(0.52, 1.25 - tier * 0.16);
    addSlash(m.x, m.y, m.angle, 1.5, 96, 0.2, '#d8b4fe', 3);
    hurtPlayer(m.dmg);
  }
}

function winMirror() {
  const { mirrorLvl: level, mirrorTierIdx: tier } = game;
  const key = mirrorKey(level, tier), reward = mirrorReward(level, tier);
  const already = !!save.mirrorCleared[key];
  if (!already) { save.mirrorCleared[key] = true; save.gold += reward; }
  const unlocksPvp = level === TRUE_MIRROR.level && !save.pvpUnlocked;
  if (unlocksPvp) save.pvpUnlocked = true;
  persist(true);
  openEnd('🏆 AYNA DÜELLOSU KAZANILDI!',
    (already ? 'Bu kademeyi daha önce geçmiştin.' : `İlk Zafer Ödülü: +${reward} 🪙`)
      + (unlocksPvp ? ' • ⚔️ Online PvP Açıldı!' : ''),
    false);
}

/* ==================== BÖLÜM AKIŞI ==================== */
function resetCombatState() {
  clearInputs();
  for (const k of ['enemies', 'projectiles', 'slashes', 'particles', 'floats', 'hazards', 'spawnQueue', 'clones', 'bolts', 'activeTraps', 'trapTimers']) game[k] = [];
  game.freezeTimer = 0; game.combo = 0; game.comboT = 0; game.hitCount = 0; game.ftueHits = 0; game.shakeT = 0;
  game.isMirror = false; game.mirrorBot = null;
  Object.assign(player, {
    vx: 0, vy: 0, angle: 0, combo: 0, comboReset: 0, atkTimer: 0, swingDur: 0, slowT: 0, shield: 0,
    dashCd: 0, dashT: 0, spinCd: 0, spinT: 0, ultCd: 0, invuln: 0.45, kbT: 0
  });
}

export function startStage(s, resetRun = true, wave = 1) {
  ensureDailyReset();
  resetCombatState();
  game.stage = clamp(s, 1, MAX_STAGE);
  game.wave = wave; game.earnedGold = 0; game.revivedThisStage = false;
  if (resetRun) game.runBuffs = freshRunBuffs();
  player.x = ARENA_W / 2; player.y = ARENA_H / 2;
  player.maxHp = maxHp(); player.hp = player.maxHp;
  player.shield = waveShield() + game.runBuffs.bonusShield;
  camera.x = player.x; camera.y = player.y;
  game.activeTraps = trapsAt(game.stage);
  game.trapTimers = game.activeTraps.map((t, i) => 4 + i * 3);
  game.mode = 'playing';
  ui.showBattle();
  persist(false);
  beginWave();
}

function beginWave() {
  const { stage, wave } = game;
  const pool = ENEMIES.filter(e => e.stage <= stage && e.ai !== 'boss');
  const boss = ENEMIES.find(e => e.stage === stage && e.ai === 'boss');
  const n = Math.min(15, 4 + Math.floor(stage * 0.12) + (wave === 2 ? 2 : 0));
  const scale = 1 + (stage - 1) * 0.078 + Math.pow(Math.max(0, stage - 16), 1.22) * 0.026;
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
    game.spawnQueue.push({ tpl: boss, scale: scale * 0.74, x: ARENA_W / 2 + 380, y: ARENA_H / 2, t: 1.7 });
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
  addFloat(player.x, player.y - 34, `DALGA ${game.wave}!`, '#ffe89e');
  beginWave();
}

export function startMirror(level, tierIdx) {
  ensureDailyReset();
  resetCombatState();
  game.isMirror = true; game.mirrorLvl = level; game.mirrorTierIdx = tierIdx; game.revivedThisStage = true;
  game.runBuffs = freshRunBuffs();
  player.x = ARENA_W / 2 - 220; player.y = ARENA_H / 2;
  player.maxHp = maxHp(); player.hp = player.maxHp;
  player.shield = waveShield();
  camera.x = ARENA_W / 2; camera.y = ARENA_H / 2;
  game.mirrorBot = createMirrorBot(level, tierIdx);
  game.mode = 'mirror';
  ui.showBattle();
}

function stageClear() {
  ensureDailyReset();
  clearInputs();
  const { stage } = game;
  const bonus = Math.round((34 + stage * 9) * goldMult());
  game.lastClearBonus = bonus; game.doubledThisClear = false;
  game.earnedGold += bonus; save.gold += bonus;
  save.quests.stages = (save.quests.stages || 0) + 1;
  const firstClear = stage === save.maxStage;
  if (firstClear && stage < MAX_STAGE) save.maxStage = stage + 1;
  if (firstClear && MIRROR_LEVELS.includes(stage) && !save.snapshots[stage]) {
    save.snapshots[stage] = { dmgLv: save.forge.dmg, hpLv: save.forge.hp, skinId: save.skinId };
  }
  persist(true);
  game.hazards = []; game.projectiles = []; game.clones = []; // ekranın arkasında donuk kalmasınlar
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

/* Bu koşuda üst sınırına ulaşmamış kartlar: `level`, kart seçilince gelinecek kademedir. */
function openRunCards() {
  const { picks } = game.runBuffs;
  return RUN_CARDS.map(card => {
    const c = { ...card, level: (picks[card.id] || 0) + 1 };
    if (c.id === 'crit') {
      const room = CRIT_CAP - critChance();
      c.max = Math.min(c.max, c.level - 1 + Math.ceil(room / CRIT_CARD_STEP));
      c.desc = `Bu koşuda kritik şansın +%${Math.round(Math.min(room, CRIT_CARD_STEP) * 100)} artar.`;
    }
    return c;
  }).filter(c => c.level <= c.max);
}

function takeRunCard(card) {
  card.apply(game.runBuffs);
  game.runBuffs.picks[card.id] = card.level;
}

/* Normal bölüm sonu seçenekleri: 3 koşu kartı; hepsi dolduysa altın veya iyileşme yedeği. */
function runCardChoices(next) {
  const buffs = game.runBuffs, open = openRunCards();
  if (open.length > 0) {
    return shuffled(open).slice(0, 3).map(c => ({
      title: c.title, desc: `${c.desc} (Kademe ${c.level}/${c.max})`,
      pick() { takeRunCard(c); next(); }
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

/* Bölüm sonu ekranının içeriği: başlık, açıklama ve seçilebilir kartlar. */
function clearChoices() {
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
            ? 'Güncel kılıç ve zırh seviyeni kopyalayan aynanla tekrar savaş.'
            : 'Güncel kılıç ve zırh seviyeni kopyalayan aynayı yen, Online PvP\'yi aç!',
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

  return {
    title: `🏆 BÖLÜM ${stage} TAMAMLANDI!`,
    sub: `Kazanılan Altın: +${earnedGold} 🪙 (Kaydedildi). Sonraki bölüm için 1 kart seç:`,
    choices: runCardChoices(next)
  };
}

/* ==================== DURAKLATMA / BİTİŞ ==================== */
function openEnd(title, desc, isPause) {
  clearInputs();
  game.mode = isPause ? 'paused' : 'ended';
  ui.hideBattle();
  ui.showEnd({
    title, desc, isPause,
    canRevive: !isPause && !game.isMirror && !game.revivedThisStage && player.hp <= 0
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
  openEnd('⏸ DURAKLATILDI', `${game.isMirror ? 'Ayna Düellosu' : `Bölüm ${game.stage}`} • İlerlemen güvende.`, true);
}

/* Ayarlar açılırken: duraklatır ama duraklatma ekranını göstermez. */
export function pauseForMenu() {
  if (!isActive()) return;
  clearInputs();
  game.mode = 'paused';
  ui.hideBattle();
}

function togglePause() {
  if (game.adRunning) return;
  if (isActive()) pauseBattle(); else resumeBattle();
}

export function retry() {
  if (game.mode === 'paused') resumeBattle();
  else if (game.isMirror) startMirror(game.mirrorLvl, game.mirrorTierIdx);
  else startStage(game.stage, true);
}

export function leaveBattle() {
  resetCombatState();
  game.mode = 'lobby';
  ui.hideBattle();
}
export function goToLobby() { leaveBattle(); ui.showLobby(); }

export function revive() {
  if (game.mode !== 'ended' || game.isMirror || game.revivedThisStage) return;
  game.revivedThisStage = true;
  player.hp = Math.round(player.maxHp * 0.65);
  player.invuln = 2.0;
  camera.x = player.x; camera.y = player.y;
  game.mode = 'playing';
  ui.showBattle();
  addFloat(player.x, player.y - 30, '✨ CANLANDIN!', '#3cd070');
}

export function doubleClearGold() {
  if (game.mode !== 'upgrade' || game.doubledThisClear) return;
  game.doubledThisClear = true;
  save.gold += game.lastClearBonus;
  game.earnedGold += game.lastClearBonus;
  persist(true);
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
  takeRunCard(card);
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
function tickTimers(dt) {
  for (const k of ['atkTimer', 'swingDur', 'slowT', 'spinT', 'invuln', 'kbT']) if (player[k] > 0) player[k] -= dt;
  for (const k of ['dashCd', 'spinCd', 'ultCd']) if (player[k] > 0) player[k] = cheat('noCd') ? 0 : Math.max(0, player[k] - dt);
  /* 3'lü kombo: süre içinde yeni vuruş gelmezse zincir baştan başlar. */
  if (player.comboReset > 0) {
    player.comboReset -= dt;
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
    if (player.dashT <= 0 && save.masteries.includes('dash_nova')) {
      addFx(player.x, player.y, skin().fx2, 12, 220);
      for (const en of game.enemies) if (dist(en, player) < 125) hitEnemy(en, dmg() * 1.1);
      if (game.mirrorBot && dist(game.mirrorBot, player) < 125) hitMirrorBot(dmg() * 1.1);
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
    if (player.kbT > 0) { player.x += player.kbVx * dt; player.y += player.kbVy * dt; }
  }
  player.x = clampX(player.x); player.y = clampY(player.y);
  camera.x += (player.x - camera.x) * Math.min(1, dt * 8);
  camera.y += (player.y - camera.y) * Math.min(1, dt * 8);
}

function updateClones(dt) {
  for (let i = game.clones.length - 1; i >= 0; i--) {
    const cl = game.clones[i];
    cl.life -= dt; cl.cd -= dt;
    const target = game.mirrorBot || nearestEnemy(player, 650);
    if (target) {
      const a = Math.atan2(target.y - cl.y, target.x - cl.x);
      cl.x += Math.cos(a) * 260 * dt; cl.y += Math.sin(a) * 260 * dt;
      if (dist(target, cl) < 54 && cl.cd <= 0) {
        cl.cd = 0.45;
        if (target === game.mirrorBot) hitMirrorBot(dmg() * 0.6); else hitEnemy(target, dmg() * 0.7);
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
    if (!p.fromPlayer && game.freezeTimer > 0) continue; // donmuş mermi durur ve değince zarar vermez
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.fromPlayer) {
      for (const en of game.enemies) {
        if (p.hitSet.has(en) || dist(en, p) >= en.r + p.r) continue;
        p.hitSet.add(en);
        hitEnemy(en, p.dmg);
      }
      if (bot && !p.hitSet.has(bot) && dist(bot, p) < bot.r + p.r) {
        p.hitSet.add(bot);
        hitMirrorBot(p.dmg);
      }
    } else if (dist(player, p) < player.r + p.r) {
      hurtPlayer(p.dmg); p.life = 0;
      if (!isActive()) return;
    }
    if (p.life <= 0 || p.x < 40 || p.x > ARENA_W - 40 || p.y < 40 || p.y > ARENA_H - 40) game.projectiles.splice(i, 1);
  }
}

function updateEffects(dt) {
  game.slashes = game.slashes.filter(s => (s.life -= dt) > 0);
  game.bolts = game.bolts.filter(b => (b.life -= dt) > 0);
  game.particles = game.particles.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
  game.floats = game.floats.filter(f => { f.y -= 36 * dt; f.life -= dt; return f.life > 0; });
}

function update(dt) {
  game.ambient += dt;
  const count = gfxProfile().embers;
  for (let i = 0; i < count; i++) {
    const em = embers[i];
    em.y -= em.s * dt;
    if (em.y < 30) { em.y = ARENA_H - 30; em.x = Math.random() * ARENA_W; }
  }
  if (game.shakeT > 0) game.shakeT -= dt; // savaş dışında da söner: yenilgi/duraklatma ekranı titremesin
  if (!isActive()) {
    if (game.mode !== 'paused') { // duraklatmada kamera sabit kalır, devam edince zıplamaz
      updateEffects(dt);
      camera.x = ARENA_W / 2 + Math.cos(game.ambient * 0.22) * 180;
      camera.y = ARENA_H / 2 + Math.sin(game.ambient * 0.18) * 110;
    }
    return;
  }

  tickTimers(dt);
  updatePlayer(dt);
  updateClones(dt);
  /* Aşağıdaki adımların her biri savaşı bitirebilir. */
  for (const step of [updateMirrorBot, updateSpawns, updateTraps, updateEnemies, updateProjectiles]) {
    step(dt);
    if (!isActive()) return;
  }
  updateEffects(dt);

  if (!game.isMirror && game.enemies.length === 0 && game.spawnQueue.length === 0) {
    if (game.wave < WAVES_PER_STAGE) startNextWave(); else stageClear();
  }
}

let lastT = 0;
function loop(now) {
  try {
    const dt = clamp((now - lastT) / 1000, 0, 0.05);
    lastT = now;
    update(dt);
    if (isActive()) ui.frame();
    render();
  } catch (err) { console.error('Döngü hatası:', err); }
  requestAnimationFrame(loop);
}
export function startLoop() {
  lastT = performance.now();
  requestAnimationFrame(loop);
}
