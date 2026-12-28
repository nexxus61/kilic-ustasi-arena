/* ============================================================================
 * wardrobe.js — Kostüm mağazası: canlı vitrin, kostüm kartları, satın alma, kuşanma ve Sv. 1–5
 * yükseltme. ui.js'i import etmez, gerekenleri initWardrobe() ile alır.
 * ==========================================================================*/
import { SKINS } from './data.js';
import { KITS, MAX_COSTUME_LEVEL, upgradeCost, kitRows } from './costumes.js';
import { save, persist, skin, skinLevel, isSandbox } from './state.js';
import { rich } from './icons.js';
import { heroScene } from './preview.js';
import { dropSprites } from './draw-kit.js';
import { tone, buzz } from './audio.js';

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('tr-TR');
let app = null;      // { showToast, refreshLobby, guardBuy }
let selected = 0;    // vitrindeki kostüm
let showMax = false; // vitrin Sv. 5 görünümünü mü gösteriyor
let stage = null;    // vitrin sahnesi
let cards = null;    // [{ id, node, info, scene, visible }]: bir kez kurulur, sonra yalnızca metinleri yenilenir

const owns = id => save.ownedSkins.includes(id);
const pips = lv => `<span class="pips" aria-hidden="true">${Array.from({ length: MAX_COSTUME_LEVEL }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
const levelTag = lv => `<span class="lv-tag${lv >= MAX_COSTUME_LEVEL ? ' max' : ''}">${lv >= MAX_COSTUME_LEVEL ? '★ ' : ''}Sv. ${lv}/${MAX_COSTUME_LEVEL}</span>`;
const statRows = (id, lv) => `<dl class="kit-rows">${kitRows(id, lv).map(r =>
  `<div><dt>${r.label}</dt><dd><b>${r.now}</b>${r.next ? `<span class="up">→ ${r.next}</span>` : ''}</dd></div>`).join('')}</dl>`;

/* ==================== İŞLEMLER ==================== */
function buyOrWear(id) {
  if (skin().id === id) return;
  if (owns(id)) { wear(id); return; }
  const { price } = SKINS[id];
  if (save.gold < price) return;
  app.guardBuy(() => { // kayıtlı koşu varsa önce sorar: bu arada kayıt değişmiş olabilir
    if (owns(id) || save.gold < price) return;
    save.gold -= price;
    save.ownedSkins.push(id);
    celebrate(520);
    wear(id);
  });
}
function wear(id) { save.skinId = id; finish(id); }
function upgrade(id) {
  const lv = skinLevel(id), cost = upgradeCost(id, lv);
  if (!owns(id) || cost === null || save.gold < cost) return;
  app.guardBuy(() => levelUp(id, lv, cost));
}
function levelUp(id, lv, cost) {
  if (skinLevel(id) !== lv || save.gold < cost) return;
  save.gold -= cost;
  save.costumeLevels[id] = lv + 1;
  celebrate(lv + 1 === MAX_COSTUME_LEVEL ? 700 : 600);
  finish(id);
  if (!isSandbox()) app.showToast(lv + 1 === MAX_COSTUME_LEVEL ? `★ ${SKINS[id].name} USTA seviyesinde! 💾` : `⬆ ${SKINS[id].name} Sv. ${lv + 1} oldu 💾`);
}
function celebrate(freq) { tone(freq, 0.3, 'triangle', 0.07, 360); buzz(25); }
/* persist(true): cihaza hemen yazar, buluta her zamanki gecikmeli yoldan gider. */
function finish(id) {
  persist(true);
  showMax = false;
  if (id !== selected) select(id, false); else { renderInfo(); syncStage(); }
  refreshCards();
  app.refreshLobby();
  stage.play();
}

function actionButton(id) {
  const b = document.createElement('button'), own = owns(id), worn = skin().id === id;
  b.type = 'button';
  b.className = own ? 'btn-eq' : 'btn-buy';
  rich(b, worn ? '✓ KUŞANILDI' : own ? 'KUŞAN' : `AL 🪙 ${fmt(SKINS[id].price)}`);
  b.disabled = worn || (!own && save.gold < SKINS[id].price);
  b.onclick = e => { e.stopPropagation(); buyOrWear(id); };
  return b;
}
function upgradeButton(id) {
  const b = document.createElement('button'), lv = skinLevel(id), cost = upgradeCost(id, lv);
  b.type = 'button'; b.className = 'btn-up';
  rich(b, cost === null ? '★ USTA' : `⬆ Sv. ${lv + 1} • 🪙 ${fmt(cost)}`);
  b.disabled = !owns(id) || cost === null || save.gold < cost;
  if (cost !== null) b.setAttribute('aria-label', `${SKINS[id].name}: Sv. ${lv + 1} seviyesine yükselt, ${fmt(cost)} altın`);
  b.onclick = e => { e.stopPropagation(); upgrade(id); };
  return b;
}

/* ==================== VİTRİN ==================== */
function syncStage() { stage.setLevel(showMax ? MAX_COSTUME_LEVEL : skinLevel(selected)); }
function select(id, scroll = true) {
  selected = id; showMax = false;
  stage = heroScene($('wdCanvas'), id, skinLevel(id));
  renderInfo();
  for (const cd of cards) cd.node.classList.toggle('selected', cd.id === id);
  if (scroll) { $('scrSkins').scrollTo({ top: 0, behavior: 'smooth' }); stage.play(); }
}
function renderInfo() {
  const sk = SKINS[selected], kit = KITS[selected], lv = skinLevel(selected), cost = upgradeCost(selected, lv);
  $('wdName').innerHTML = `${sk.name} <span class="tier" style="color:${sk.fx}">${sk.tier}</span>`;
  $('wdLevel').innerHTML = `${levelTag(lv)}${pips(lv)}`;
  $('wdDesc').textContent = sk.desc;
  $('wdKit').innerHTML = `<h4>${kit.icon} ${kit.passive}</h4><p>${kit.how}</p>${statRows(selected, lv)}`;
  rich($('wdHint'), !owns(selected) ? 'Satın alınca Sv. 1 ile başlar ve hemen kuşanılır.'
    : cost === null ? 'Bu kostüm ustalık seviyesinde: yeteneği ve parıltısı en üst düzeyde.'
      : save.gold < cost ? `Sonraki seviye için ${fmt(cost - save.gold)} 🪙 daha gerekiyor.` : 'Yükseltmek yeteneği güçlendirir, aurayı ve kılıç izini zenginleştirir.');
  $('wdActions').replaceChildren(actionButton(selected), upgradeButton(selected));
  $('btnWdMax').textContent = showMax ? '↩ Şu anki hâli' : '★ Sv. 5 hâli';
  $('btnWdMax').setAttribute('aria-pressed', showMax);
  $('btnWdMax').hidden = lv >= MAX_COSTUME_LEVEL;
}

/* ==================== KARTLAR ==================== */
/* Ekranda görünmeyen kartın sahnesi işlemez. */
const watcher = new IntersectionObserver(entries => {
  for (const e of entries) { const cd = cards && cards.find(x => x.node === e.target); if (cd) cd.visible = e.isIntersecting; }
}, { rootMargin: '40px' });

function buildCards() {
  cards = SKINS.map(sk => {
    const node = document.createElement('div'), canvas = document.createElement('canvas'), info = document.createElement('div');
    node.className = 'card wd-card'; canvas.className = 'wd-mini'; info.className = 'wd-info';
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${sk.name} önizlemesi`);
    node.style.setProperty('--tone', sk.fx);
    node.append(canvas, info);
    node.onclick = () => select(sk.id);
    watcher.observe(node);
    return { id: sk.id, node, info, scene: heroScene(canvas, sk.id, skinLevel(sk.id), true), visible: true };
  });
  $('skinGrid').replaceChildren(...cards.map(cd => cd.node));
}
function refreshCards() {
  $('skinGold').textContent = fmt(save.gold);
  for (const cd of cards) {
    const sk = SKINS[cd.id], kit = KITS[cd.id], lv = skinLevel(cd.id), foot = document.createElement('div');
    cd.scene.setLevel(lv);
    cd.node.classList.toggle('worn', skin().id === cd.id);
    cd.info.innerHTML = `<h3>${sk.name} <span class="tier" style="color:${sk.fx}">${sk.tier}</span></h3>
      <p class="wd-line">${levelTag(lv)}${pips(lv)}</p><p><b class="kit-name">${kit.icon} ${kit.passive}</b> — ${kit.how}</p>${statRows(cd.id, lv)}`;
    foot.className = 'foot wd-foot';
    foot.append(actionButton(cd.id), ...(owns(cd.id) ? [upgradeButton(cd.id)] : []));
    cd.info.append(foot);
  }
}

/* Mağaza açılınca ve kayıt dışarıdan değişince çağrılır. */
export function renderWardrobe() {
  if (!cards) buildCards();
  if (!stage) select(skin().id, false); else { renderInfo(); syncStage(); }
  refreshCards();
}
/* Mağazaya her girişte kuşanılan kostüm vitrinde durur. */
export function openWardrobe() { stage = null; renderWardrobe(); }
/* Çıkınca büyük önizleme görüntüleri ve on bir tuvalin piksel belleği bırakılır. */
export function closeWardrobe() {
  if (!stage) return;
  stage.release(); stage = null;
  for (const cd of cards) cd.scene.release();
  dropSprites();
}

/* Her karede: vitrin tam hızda, kartlar sırayla üç karede bir. */
let turn = 0;
export function stepWardrobe(dt) {
  if (!stage) return;
  stage.step(dt); stage.draw();
  turn = (turn + 1) % 3;
  for (let i = 0; i < cards.length; i++) {
    const cd = cards[i];
    if (!cd.visible) continue;
    cd.scene.step(dt);
    if (i % 3 === turn) cd.scene.draw();
  }
}

export function initWardrobe(hooks) {
  app = hooks;
  $('btnWdPlay').onclick = () => { stage.play(); tone(300, 0.12, 'triangle', 0.05, 120); };
  $('btnWdMax').onclick = () => { showMax = !showMax; syncStage(); renderInfo(); stage.play(); };
}
