/* ============================================================================
 * encounter.js — Bölüm başındaki tanıtım ekranı: ilk kez karşılaşılan rakip, boss ve tuzaklar.
 * Aynı bölümde birden fazlası varsa hepsi tek pencerede yan yana durur. Savaş, "Savaşa Başla"ya
 * basılana kadar beklemededir (game.mode === 'intro'). ui.js'i import etmez.
 * ==========================================================================*/
import { save, skinLevel, game } from './state.js';
import { enemyScene, trapScene } from './preview.js';
import { dropSprites } from './draw-kit.js';

const $ = id => document.getElementById(id);
let shown = [], scenes = [];

function introCard(x) {
  const node = document.createElement('article'), canvas = document.createElement('canvas'), info = document.createElement('div');
  node.className = `intro-card ${x.kind}`; canvas.className = 'intro-cvs'; info.className = 'intro-info';
  node.style.setProperty('--tone', x.col);
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${x.name} canlı önizlemesi`);
  info.innerHTML = `<span class="intro-badge">${x.badge}</span><h3>${x.name}</h3><p>${x.tip}</p>`;
  node.append(canvas, info);
  scenes.push((x.kind === 'trap' ? trapScene : enemyScene)(canvas, x.refId, save.skinId, skinLevel()));
  return node;
}

export function openEncounter(list) {
  shown = list; scenes = [];
  $('introTitle').textContent = `Bölüm ${game.stage}`;
  $('introSub').textContent = list.length > 1 ? `Bu bölümde ${list.length} yenilik seni bekliyor` : 'Bu bölümde yeni bir şey seni bekliyor';
  $('introCards').replaceChildren(...list.map(introCard));
  $('introCards').classList.toggle('single', list.length === 1);
}
/* Ayarlar'dan dönünce: sahneler zaten kuruluysa yeniden kurulmaz. */
export function renderEncounter() { if (!scenes.length && shown.length) openEncounter(shown); }
export function closeEncounter() {
  if (!scenes.length) return;
  shown = []; scenes = [];
  $('introCards').replaceChildren();
  dropSprites();
}
export function stepEncounter(dt) { for (const s of scenes) { s.step(dt); s.draw(); } }
