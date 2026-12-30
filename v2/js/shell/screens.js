/* ============================================================================
 * screens.js — Kabuğun ekranları: kapı, durum paneli, temizlik sonucu, onay penceresi ve bildirim. Yalnızca DOM kurar;
 * ne yapılacağını main.js'in verdiği işlevler belirler. Metinler textContent ile yazılır.
 * ==========================================================================*/
import { V2_VERSION, V2_PHASE } from './config.js';

export const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-') || k === 'role') node.setAttribute(k, v); else node[k] = v;
  }
  node.append(...children.filter(c => c !== null));
  return node;
}
export const button = (text, onclick, className = 'btn') => el('button', { type: 'button', textContent: text, className, onclick });
const back = (className = 'btn primary') => el('a', { href: '../', className, textContent: 'v1.3.4\'e Dön' });
const card = (title, ...children) => el('section', { className: 'card' }, el('h2', { textContent: title }), ...children);
export const line = (text, className = 'note') => el('p', { textContent: text, className });

let toastTimer = 0;
export function toast(text) {
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}
/* Onaylandıysa true. Esc ve pencere dışı vazgeçmektir. */
export function ask(title, text, yes) {
  if (typeof HTMLDialogElement === 'undefined') return Promise.resolve(window.confirm(`${title}\n\n${text}`)); // iOS 15.3 ve öncesi
  return new Promise(resolve => {
    const box = el('dialog', { className: 'ask' }), end = answer => () => box.close(answer);
    box.append(el('h2', { textContent: title }), line(text), el('div', { className: 'row' }, button('Vazgeç', end('')), button(yes, end('yes'), 'btn danger')));
    box.onclick = e => { if (e.target === box) box.close(''); };
    box.onclose = () => { box.remove(); resolve(box.returnValue === 'yes'); };
    document.body.append(box);
    box.showModal();
  });
}

/* ==================== KAPI ==================== */
const LOGIN = 'Önce v1.3.4\'ü açıp admin hesabıyla giriş yap.';
const LOCKED = {
  oturum_yok: ['Oturum bulunamadı', LOGIN],
  misafir: ['Misafir hesabıyla girilemez', LOGIN],
  sure_doldu: ['Oturumun süresi dolmuş', `${LOGIN} Hesabın zaten açıksa v1.3.4 oturumu açılışta kendisi yeniler; Admin Paneli'nden yeniden girmen yeter.`],
  yetkisiz: ['Bu alan kilitli', 'v2 yalnızca admin testine açık. Bu hesabın admin yetkisi yok.'],
  cevrimdisi: ['İnternet bağlantısı yok', 'Admin yetkisi her girişte sunucudan doğrulanır. Bağlantı gelince tekrar dene.'],
  ulasilamadi: ['Sunucuya ulaşılamadı', 'Admin yetkisi doğrulanamadı. Biraz sonra tekrar dene.'],
  acilamadi: ['v2 açılamadı', 'Beklenmeyen bir hata oluştu. Tekrar dene; düzelmezse v2\'yi bu cihazdan kaldırıp yeniden gir.']
};
const gate = (...children) => app.replaceChildren(el('section', { className: 'gate' },
  el('h1', { textContent: 'Kılıç Ustası: Arena ' }, el('span', { className: 'ver', textContent: 'v2' })), ...children));

/* Açılış adımları sürelidir; yine de uzarsa oyuncu bu ekranda çaresiz kalmasın. */
const SLOW_MS = 6000;
export function showChecking(text, onRetry) {
  const note = line(text), slow = el('div', { className: 'slow', hidden: true }, line('Beklenenden uzun sürdü.'), button('Tekrar Dene', onRetry));
  gate(note, back(), slow);
  setTimeout(() => { slow.hidden = false; }, SLOW_MS);
}
/* onRemove: cihazda v2 dosyası varsa kaldırma işlevi, yoksa null. */
export function showLocked(reason, { onRetry, onRemove }) {
  const [title, text] = LOCKED[reason] || LOCKED.ulasilamadi;
  gate(el('h2', { textContent: title }), line(text), back(), button('Tekrar Dene', onRetry), onRemove && removeSection(onRemove));
}
/* Nadir kullanılır: panelde de kapıda da en altta ve küçük durur. */
const removeSection = onRemove => el('footer', { className: 'remove' },
  button('v2\'yi Bu Cihazdan Kaldır', onRemove, 'btn small'), line('v2\'nin bu cihazdaki bütün dosyaları silinir. İstersen sonra yeniden girebilirsin.'));
const LEFTOVER = { sw: 'v2\'nin çevrimdışı çalışma dosyası', onbellek: 'v2 sayfa dosyaları', yerel: 'Test ilerlemesi ve grafik ayarı', veritabani: 'Test yedeği ve günlük' };
export function showRemoved(report, onRestart) {
  const clean = Object.values(report).every(Boolean);
  gate(
    el('h2', { textContent: clean ? 'v2 bu cihazdan kaldırıldı' : 'v2\'nin bir kısmı silinemedi' }),
    line(clean ? 'v1.3.4\'teki ilerlemen ve hesabın aynen duruyor.' : 'v2 başka bir sekmede açıksa onu kapat, v2\'yi yeniden açıp tekrar kaldır. Silinemeyenler:'),
    clean ? null : el('ul', { className: 'leftover' }, ...Object.keys(LEFTOVER).filter(key => !report[key]).map(key => el('li', { textContent: LEFTOVER[key] }))),
    back(), button('v2\'yi Yeniden Aç', onRestart)
  );
}

/* ==================== DURUM PANELİ ==================== */
const CHOICES = [['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek'], ['auto', 'Otomatik']];
export const LEVEL_NAME = Object.fromEntries(CHOICES);
const AUDIO_TEXT = { yok: 'Bu tarayıcı Web Audio desteklemiyor.', bekliyor: 'Hazır; ilk dokunuşta açılır.', calisiyor: 'Ses açık.', askida: 'Askıda; bir sonraki dokunuşta açılır.' };

/* trials, levels: { kimlik: ad } • picked: { trial, level } • record(trial, level): en iyi sonuç metni
 * actions: { play, pick, choose, testAudio, restart, remove, readLog } */
export function showPanel({ trials, levels, picked, record, actions }) {
  const canvas = el('canvas', { className: 'preview', role: 'img', 'aria-label': 'Grafik kalitesi önizlemesi' });
  const picks = CHOICES.map(([id, name]) => button(name, () => actions.choose(id), 'seg'));
  const active = line('', 'val'), sound = line('', 'val'), save = line('', 'val'), saveNote = line('');
  const rows = el('ol', { className: 'log' }), logBox = el('details', {}, el('summary', { textContent: 'Günlük (son 20)' }), rows);
  logBox.ontoggle = async () => {
    if (!logBox.open) return;
    const list = await actions.readLog();
    rows.replaceChildren(...list.map(r => el('li', { textContent: `${new Date(r.an).toLocaleTimeString('tr-TR')} • ${r.tur} • ${r.metin}` })));
  };
  const best = Object.fromEntries(Object.keys(trials).map(id => [id, el('small')]));
  const trialPicks = Object.entries(trials).map(([id, name]) => { const b = button('', () => choosePlay({ trial: id }), 'seg'); b.append(name, best[id]); return [id, b]; });
  const levelPicks = Object.entries(levels).map(([id, name]) => [id, button(name, () => choosePlay({ level: id }), 'seg')]);
  function choosePlay(next) { Object.assign(picked, next); if (Object.keys(next).length) actions.pick(picked); showPlay(); }
  function showPlay() {
    for (const [list, on] of [[trialPicks, picked.trial], [levelPicks, picked.level]]) for (const [id, b] of list) { b.classList.toggle('on', id === on); b.setAttribute('aria-pressed', id === on); }
    for (const id of Object.keys(trials)) best[id].textContent = record(id, picked.level);
  }
  showPlay();

  app.replaceChildren(el('div', { className: 'panel' },
    el('header', {},
      el('h1', { textContent: 'Kılıç Ustası: Arena' }),
      el('p', { className: 'ver', textContent: `v${V2_VERSION} (${V2_PHASE})` }),
      line('Admin doğrulandı. Burası v1.3.4\'ten ayrı bir test alanıdır.')),
    back('btn'),
    card('Dövüş Denemesi', el('div', { className: 'trials', role: 'group', 'aria-label': 'Deneme' }, ...trialPicks.map(p => p[1])), el('div', { className: 'segs three', role: 'group', 'aria-label': 'Zorluk' }, ...levelPicks.map(p => p[1])),
      button('Savaşa Gir', () => actions.play(picked), 'btn primary'),
      el('ul', { className: 'keys' }, ...['VUR: basılı tut. Üçüncü savuruş en sertidir.', 'ATIL: darbeden hemen önce atılırsan rakipler yavaşlar ve ATIL geri gelir.', 'DÖN: çevreni keser, kalkanı kırar, okları düşürür.'].map(textContent => el('li', { textContent })))),
    card('Grafik Kalitesi', canvas, el('div', { className: 'segs', role: 'group', 'aria-label': 'Grafik kalitesi' }, ...picks), active,
      line('Otomatik: cihaza uygun seviyeyle başlar, kareler yavaşlarsa kaliteyi kendisi düşürür. Elle seçilen seviye değişmez.')),
    card('Ses', sound, button('Ses Testi', actions.testAudio), line('Vuruş, kritik ve kılıç çarpışması sırayla çalar. Ses gelmiyorsa telefonun sessiz anahtarını ve ses düzeyini kontrol et.')),
    card('Test Kaydı', save, saveNote, button('Testi Baştan Başlat', actions.restart), line('Test ilerlemen silinir, v2 açık kalır.'), logBox),
    removeSection(actions.remove)
  ));

  return {
    canvas, refresh: showPlay,
    quality(choice, level, guarded, { fps, ratio, count }) {
      picks.forEach((b, i) => { const on = CHOICES[i][0] === choice; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      active.textContent = `Etkin: ${LEVEL_NAME[level]}${guarded ? ' (koruma indirdi)' : ''} • ${ratio.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}× çözünürlük • ${count} parçacık${fps === null ? '' : ` • ${fps} FPS`}`;
    },
    audio(state) { sound.textContent = AUDIO_TEXT[state]; },
    save({ stamp, bytes, local, idb, note }) {
      const at = stamp ? new Date(stamp).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'medium' }) : '—';
      save.textContent = `Son yazma: ${at} • ${(bytes / 1024).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} KB`;
      saveNote.textContent = `Cihaz kaydı: ${local ? 'çalışıyor' : 'yazılamadı'} • IndexedDB yedeği: ${idb ? 'çalışıyor' : idb === null ? 'bekliyor' : 'yazılamadı'}${note ? ` • ${note}` : ''}`;
    }
  };
}
