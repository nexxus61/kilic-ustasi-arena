/* ============================================================================
 * fight-screen.js — Savaşın ekranı: tuval, can çubuğu, düğmeler, rakip tanıtımı, duraklatma ve sonuç. Kuralları bilmez; verilen
 * sayıyı gösterir. Her öğe yalnızca değeri değişince güncellenir.
 * ==========================================================================*/
import { adButton } from './ad-screen.js';
import { app, button, coin, el, keyed, line, off, tool } from './ui.js';
import { icon } from './icons.js';
import { emblem } from './emblem.js';
import { createBanner } from './speech.js';
import { moveList } from './side-screens.js';
import { live, locale, txt } from '../core/i18n.js';

const ACTS = live(() => [['vur', txt('fightScreen.0.1'), 'kilic'], ['atil', txt('fightScreen.1.1'), 'atil'], ['don', txt('fightScreen.2.1'), 'don'], ['ulti', txt('fightScreen.3.1'), 'ulti']]);

/* input: girdi modülü • onPause: duraklatma düğmesi • gold: altın sayacı görünsün mü • short(n): büyük sayının kısası */
export function showFight({ input, onPause, gold, short = String }) {
  const touch = window.matchMedia('(any-pointer: coarse)').matches;
  const canvas = el('canvas', { className: 'field', role: 'img', 'aria-label': txt('fightScreen.showFight.canvas.arialabel') });
  const life = el('i', { className: 'life' }), lost = el('i', { className: 'lost' }), shield = el('i', { className: 'guard' }), lifeText = el('b', { className: 'num' });
  const bar = el('div', { className: 'bar', role: 'img', 'aria-label': txt('fightScreen.showFight.bar.arialabel') }, el('div', { className: 'fill' }, lost, life, shield), icon('can'), lifeText);
  const purse = el('b', { textContent: '0' }), purseBox = el('div', { className: 'coin purse', 'aria-label': txt('fightScreen.showFight.purseBox.arialabel'), role: 'img' }, el('i'), purse); purseBox.hidden = !gold;
  const place = el('b', { className: 'place num' }), pips = el('div', { className: 'pips', role: 'img' }), track = el('div', { className: 'track-line' }, place, pips);
  const bossName = el('b'), bossLife = el('i', { className: 'life' }), bossPoise = el('i', { className: 'poise' }), bossBar = el('div', { className: 'boss', role: 'img', 'aria-label': txt('fightScreen.showFight.bossBar.arialabel'), hidden: true }, el('div', { className: 'gauge' }, bossLife, bossPoise), el('span', { className: 'boss-name' }, icon('kafa'), bossName));
  const pauseBtn = tool('dur', txt('fightScreen.showFight.pauseBtn'), onPause); pauseBtn.classList.add('pause');
  const banner = createBanner(), say = el('div', { className: 'say', role: 'status', 'aria-live': 'polite' }), knob = el('i'), stick = el('div', { className: 'stick' }, knob);
  const keys = Object.fromEntries(ACTS.map(([id, name, ico]) => {
    const fill = el('i'), b = el('button', { type: 'button', className: `act ${id}`, tabIndex: -1 }, fill, icon(ico), el('span', { textContent: name }));
    input.bindButton(b, id);
    return [id, { b, fill, left: -1 }];
  }));
  const pad = el('div', { className: 'pad' }, stick, ...Object.values(keys).map(k => k.b)); pad.hidden = !touch;
  const ulti = keys.ulti.b; ulti.hidden = true; if (!touch) { ulti.classList.add('solo'); ulti.lastChild.textContent = 'Q'; } // dokunmatik değilse düğmesi tek başına durur: doluluğu oradan görünür
  const root = el('div', { className: 'fight' }, canvas, el('div', { className: 'hud' }, el('div', { className: 'top' }, bar, purseBox, pauseBtn), el('div', { className: 'under' }, track, bossBar)), say, banner.node, pad, !touch && ulti);
  let sheet = null, resume = null, onShut = null, rest = null, sayTimer = 0, last = {};
  input.bindStick(canvas, {
    accepts: e => e.clientX < root.clientWidth * 0.55,
    show(s) {
      if (!s) rest = null; else rest ||= [stick.offsetLeft + stick.offsetWidth / 2, stick.offsetTop + stick.offsetHeight / 2]; // parmak değince bir kez ölçülür: her harekette ölçmek düzeni yeniden hesaplatırdı
      stick.classList.toggle('on', !!s);
      stick.style.transform = s ? `translate(${s.x - rest[0]}px, ${s.y - rest[1]}px)` : '';
      knob.style.transform = s ? `translate(${s.dx}px, ${s.dy}px)` : '';
    }
  });
  app.replaceChildren(root);
  document.documentElement.classList.add('fighting');

  function close() { onShut?.(); onShut = null; sheet?.remove(); sheet = null; root.classList.remove('covered'); }
  /* guard: savaş sürerken basılı kalan VUR pencereyi atlatmasın; düğmeler kısa süre kapalıdır ve odak pencerenin kendisindedir. */
  function open(kind, heading, body, buttons, guard = false) {
    close();
    const row = el('div', { className: 'choices' }, ...buttons.filter(Boolean)), box = el('section', { className: `card ${kind}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': heading }, ...body.filter(Boolean), row);
    sheet = el('div', { className: 'sheet' }, box); root.append(sheet); root.classList.add('covered');
    if (!guard) { row.querySelector('.btn').focus({ preventScroll: true }); return; }
    row.inert = true; setTimeout(() => { row.inert = false; }, 450);
    box.tabIndex = -1; box.focus({ preventScroll: true });
    box.onkeydown = e => { if (e.key === 'Enter' && !e.repeat && e.target === box && !row.inert) { e.preventDefault(); row.querySelector('.btn').click(); } };
  }
  return {
    canvas, touch, banner,
    /* Düğmelerin payı arenadan ayrılır: dikeyde altta, yatayda iki yanda. Kahraman parmağın altında kalmaz. */
    insets() {
      const w = root.clientWidth, h = root.clientHeight, tall = h > w, top = root.querySelector('.hud').offsetHeight;
      return { top, left: touch && !tall ? w * 0.17 : 0, right: touch && !tall ? Math.min(w * 0.26, pad.offsetHeight + 8) : 0, bottom: touch && tall ? Math.min(h * 0.3, pad.offsetHeight) : 0 };
    },
    life(hp, max, guard) {
      const n = Math.ceil(hp), s = Math.ceil(guard);
      if (last.hp !== n || last.max !== max) { last.hp = n; last.max = max; life.style.transform = lost.style.transform = `scaleX(${hp / max})`; lifeText.textContent = short(n); bar.classList.toggle('low', hp < max * 0.3); }
      if (last.guard !== s) { last.guard = s; shield.style.transform = `scaleX(${Math.min(1, guard / max)})`; }
    },
    gold(n) { if (last.gold === n) return; last.gold = n; purse.textContent = n.toLocaleString(locale()); },
    /* boss: son oda. Bossun çubuğu aynı satıra gelir ki arena kaymasın. */
    rooms(name, i, n, boss = false) {
      place.textContent = name;
      pips.replaceChildren(...Array.from({ length: n }, (_, k) => el('i', { className: k < i ? 'done' : k === i ? 'now' : '' }))); pips.setAttribute('aria-label', txt('fightScreen.showFight.rooms', { a: i + 1, n }));
      track.hidden = boss; bossBar.hidden = !boss; last.boss = last.poise = -1;
      if (boss) { bossName.textContent = ''; bossLife.style.transform = bossPoise.style.transform = 'scaleX(0)'; }
    },
    boss(name, hp, poise, rage) {
      const a = Math.round(hp * 200), b = Math.round(poise * 100);
      if (last.boss !== a) { last.boss = a; bossLife.style.transform = `scaleX(${hp})`; bossName.textContent = name; bossBar.classList.toggle('rage', rage); }
      if (last.poise !== b) { last.poise = b; bossPoise.style.transform = `scaleX(${poise})`; }
    },
    /* left: 0 hazır … 1 yeni kullanıldı */
    cool(id, left) { const k = keys[id], v = Math.round(left * 50) / 50; if (k.left === v) return; k.left = v; k.fill.style.transform = `scaleY(${v})`; k.b.classList.toggle('ready', v === 0); },
    /* Çift Adım: kaç atılış hazır */
    steps(n) { if (last.steps === n) return; last.steps = n; keys.atil.b.dataset.n = n || ''; },
    /* Takılı ultinin düğmesi; ulti yoksa hiç çizilmez. badge: dolunca yanan yemin simgesi */
    ulti(id, ad, badge) { ulti.hidden = !id; if (!id) return; ulti.querySelector('.emblem')?.remove(); if (badge) ulti.prepend(emblem(badge)); ulti.querySelector('.ico').replaceWith(icon(id)); ulti.setAttribute('aria-label', txt('fightScreen.showFight.ulti', { ad })); },
    say(big, small = '', ms = 1600, tur = '') { say.dataset.tur = tur; say.replaceChildren(...[big && el('strong', { textContent: big }), small && el('span', { textContent: small })].filter(Boolean)); say.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => say.classList.remove('on'), ms); },
    /* Yazıyı beklemeden kaldırır; tur verilirse yalnızca o türden olanı. Metin de silinir: sönerken sahnenin üstünde okunmasın. */
    unsay(tur) { if (tur && say.dataset.tur !== tur) return; clearTimeout(sayTimer); say.classList.remove('on'); say.replaceChildren(); },
    /* Yeni rakip veya tuzak kartı. tag: üstündeki etiket • scene: sahnenin sözlü tarifi • moves: ilk savaşta hamleler de öğretilir • play(canvas): canlı sahneyi başlatır, durduranı döndürür */
    meet({ tag, ad, scene, about, moves, play, onStart }) {
      const stage = el('canvas', { className: 'dojo', role: 'img', 'aria-label': scene });
      open(`meet${moves ? ' first' : ''}`, `${tag}: ${ad}`, [
        el('div', { className: 'who' }, el('span', { className: 'tag', textContent: tag }), el('h2', { textContent: ad })),
        el('div', { className: 'stage' }, stage), line(about, 'about'), moves && moveList(moves)
      ], [button(txt('fightScreen.showFight.meet.0'), onStart, 'btn primary', 'kilic')], true);
      onShut = play(stage);
    },
    /* feel: [{ k, on, icons: [açık, kapalı], label, flip }] • extra: { text, ico, off, run } veya null */
    paused({ title, note, feel, extra, onResume, onRestart, onLeave, onAdmin }) {
      resume = onResume;
      const quick = feel.map(f => { let on = f.on; const b = keyed(tool(f.icons[on ? 0 : 1], f.label, () => { on = !on; f.flip(on); show(); }), f.k); const show = () => { b.replaceChildren(icon(f.icons[on ? 0 : 1])); b.setAttribute('aria-pressed', on); b.classList.toggle('mute', !on); }; show(); return b; });
      open('rest', txt('fightScreen.showFight.paused'), [el('div', { className: 'headline' }, el('h2', { textContent: txt('fightScreen.paused.0.textContent') }), el('div', { className: 'quick' }, ...quick)), line(title, 'ver'), note && line(note)],
        [button(txt('fightScreen.showFight.paused.0'), onResume, 'btn primary', 'oyna'), extra && keyed(off(button(extra.text, extra.run, 'btn', extra.ico), extra.off), 'ek'), onRestart && button(txt('fightScreen.showFight.paused.1'), onRestart, 'btn', 'yenile'), button(txt('fightScreen.showFight.paused.2'), onLeave), onAdmin && keyed(button(txt('fightScreen.showFight.paused.3'), onAdmin, 'btn', 'ayar'), 'admin')]);
    },
    resume() { if (sheet) resume?.(); },
    /* Son darbeden sonra ekran kararır; kutlama yoktur. */
    hush() { root.classList.add('hush'); },
    /* still: kutlamasız kart • gains: [{ ico, value, label }] • rows: [ad, değer] • actions: [metin, işlev, ikon]; ilki öne çıkar • offer: isteğe bağlı ödüllü düğme (ad-screen.js → adButton) */
    result({ won, still, heading, record, gains, rows, notes, whisper, actions, offer }) {
      banner.hide();
      root.classList.remove('hush'); open(`end ${still ? 'still' : won ? 'won' : 'lost'}`, heading, [
        el('div', { className: 'verdict' }, icon(still ? 'kirik' : won ? 'usta' : 'kafa'), el('h2', { textContent: heading })), record && line(record, 'ver'),
        gains.length ? el('ul', { className: 'gains' }, ...gains.map(g => el('li', {}, g.ico === 'altin' ? coin(g.value) : el('b', { className: 'num' }, icon(g.ico), String(g.value)), el('small', { textContent: g.label })))) : null,
        offer && offered(offer), ...notes.map(n => n && line(n)), whisper && line(whisper, 'murmur'),
        el('dl', { className: 'stats' }, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { className: 'val', textContent: v })]))
      ], actions.map(([text, run, ico], i) => button(text, run, i ? 'btn' : 'btn primary', ico)), true);
    },
    /* Dalga arası: gövdeyi çağıran kurar ve canlı tutar. */
    pane(kind, heading, body, buttons) { banner.hide(); open(kind, heading, body, buttons, true); },
    close,
    leave() { clearTimeout(sayTimer); banner.hide(); close(); document.documentElement.classList.remove('fighting'); root.remove(); }
  };
}
/* Ödül alınınca düğme söner, yerine ne eklendiği yazılır. */
function offered(o) { const said = line('', 'good'); return el('div', { className: 'offer' }, adButton({ ...o, async run() { const got = await o.run(); if (got) said.textContent = got.note; return got; } }), said); }
