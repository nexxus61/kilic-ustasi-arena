/* ============================================================================
 * screens.js — Kabuğun ekranları: kapı, durum paneli, temizlik sonucu, onay penceresi ve bildirim. Yalnızca DOM kurar;
 * ne yapılacağını main.js'in verdiği işlevler belirler. Metinler textContent ile yazılır.
 * ==========================================================================*/
import { V2_VERSION, V2_PHASE } from './config.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-') || k === 'role') node.setAttribute(k, v); else node[k] = v;
  }
  node.append(...children.filter(c => c !== null));
  return node;
}
const button = (text, onclick, className = 'btn') => el('button', { type: 'button', textContent: text, className, onclick });
const back = (className = 'btn primary') => el('a', { href: '../', className, textContent: 'v1.3.4\'e Dön' });
const card = (title, ...children) => el('section', { className: 'card' }, el('h2', { textContent: title }), ...children);
const line = (text, className = 'note') => el('p', { textContent: text, className });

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
  ulasilamadi: ['Sunucuya ulaşılamadı', 'Admin yetkisi doğrulanamadı. Biraz sonra tekrar dene.']
};
const gate = (...children) => app.replaceChildren(el('section', { className: 'gate' },
  el('h1', { textContent: 'Kılıç Ustası: Arena ' }, el('span', { className: 'ver', textContent: 'v2' })), ...children));

export function showChecking() { gate(line('Admin yetkisi doğrulanıyor…'), back()); }
/* onWipe: cihazda v2 izi varsa temizleme işlevi, yoksa null. */
export function showLocked(reason, { onRetry, onWipe }) {
  const [title, text] = LOCKED[reason] || LOCKED.ulasilamadi;
  gate(el('h2', { textContent: title }), line(text), back(), button('Tekrar Dene', onRetry), onWipe && button('v2 İzlerini Temizle', onWipe, 'btn danger'));
}
const TRACE_NAMES = { sw: 'Service worker kaydı', onbellek: 'kua2-cache-* önbellekleri', yerel: 'kua2_ localStorage anahtarları', veritabani: 'kua2_db veritabanı' };
export function showWiped(report, onRestart) {
  const clean = Object.values(report).every(Boolean);
  gate(
    el('h2', { textContent: clean ? 'v2 izleri temizlendi' : 'Bazı izler silinemedi' }),
    line(clean ? 'v1.3.4 kaydına, oturumuna ve önbelleğine dokunulmadı.' : 'v2 başka bir sekmede açıksa kapatıp yeniden dene.'),
    el('ul', { className: 'checks' }, ...Object.entries(TRACE_NAMES).map(([key, name]) => el('li', { className: report[key] ? 'ok' : 'bad', textContent: `${name}: ${report[key] ? 'silindi' : 'duruyor'}` }))),
    back(), button('v2\'yi Yeniden Aç', onRestart)
  );
}

/* ==================== DURUM PANELİ ==================== */
const CHOICES = [['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek'], ['auto', 'Otomatik']];
export const LEVEL_NAME = Object.fromEntries(CHOICES);
const AUDIO_TEXT = { yok: 'Bu tarayıcı Web Audio desteklemiyor.', bekliyor: 'Hazır; ilk dokunuşta açılır.', calisiyor: 'Ses açık.', askida: 'Askıda; bir sonraki dokunuşta açılır.' };

/* systems: [{ ad, takili }] • problems: kontrat denetiminin bulguları • actions: { choose, testAudio, reset, wipe, readLog } */
export function showPanel({ systems, problems, actions }) {
  const canvas = el('canvas', { className: 'preview', role: 'img', 'aria-label': 'Grafik kalitesi önizlemesi' });
  const picks = CHOICES.map(([id, name]) => button(name, () => actions.choose(id), 'seg'));
  const active = line('', 'val'), sound = line('', 'val'), save = line('', 'val'), saveNote = line('');
  const rows = el('ol', { className: 'log' }), logBox = el('details', {}, el('summary', { textContent: 'Günlük (son 20)' }), rows);
  logBox.ontoggle = async () => {
    if (!logBox.open) return;
    const list = await actions.readLog();
    rows.replaceChildren(...list.map(r => el('li', { textContent: `${new Date(r.an).toLocaleTimeString('tr-TR')} • ${r.tur} • ${r.metin}` })));
  };
  const ready = systems.filter(s => s.takili).length, sound12 = !problems.length && ready === systems.length;

  app.replaceChildren(el('div', { className: 'panel' },
    el('header', {},
      el('h1', { textContent: 'Kılıç Ustası: Arena' }),
      el('p', { className: 'ver', textContent: `v${V2_VERSION} (${V2_PHASE})` }),
      line('Admin doğrulandı. Burası v1.3.4\'ten ayrı bir test alanıdır; oyun içeriği Faz B\'de gelecek.')),
    back(),
    card('Grafik Kalitesi', canvas, el('div', { className: 'segs', role: 'group', 'aria-label': 'Grafik kalitesi' }, ...picks), active,
      line('Otomatik: cihaza uygun seviyeyle başlar, kareler yavaşlarsa kaliteyi kendisi düşürür. Elle seçilen seviye değişmez.')),
    card('Ses', sound, button('Ses Testi', actions.testAudio), line('Vuruş, kritik ve kılıç çarpışması sırayla çalar. Ses gelmiyorsa telefonun sessiz anahtarını ve ses düzeyini kontrol et.')),
    card('Test Kaydı', save, saveNote, button('0\'dan Test Kaydı Sıfırla', actions.reset), logBox),
    card('12 Sistem Kontratı', line(sound12 ? `${ready}/${systems.length} iskelet takılı, kontrat tutarlı.` : `Sorun var: ${[...problems, ...systems.filter(s => !s.takili).map(s => `${s.ad} takılı değil`)].join(' • ')}`, sound12 ? 'val' : 'val bad'),
      el('ul', { className: 'chips' }, ...systems.map(s => el('li', { textContent: s.ad, className: s.takili ? 'ok' : 'bad' })))),
    card('Temizlik', line('v2\'nin service worker kaydını, önbelleğini, ayarlarını ve test kaydını siler. v1.3.4 kaydına dokunmaz.'), button('v2 İzlerini Temizle', actions.wipe, 'btn danger'))
  ));

  return {
    canvas,
    quality(choice, level, guarded, { fps, ratio, count }) {
      picks.forEach((b, i) => { const on = CHOICES[i][0] === choice; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      active.textContent = `Etkin: ${LEVEL_NAME[level]}${guarded ? ' (koruma indirdi)' : ''} • ${ratio.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}× çözünürlük • ${count} parçacık${fps === null ? '' : ` • ${fps} FPS`}`;
    },
    audio(state) { sound.textContent = AUDIO_TEXT[state]; },
    save({ stamp, bytes, local, idb, note }) {
      const at = stamp ? new Date(stamp).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'medium' }) : '—';
      save.textContent = `Son yazma: ${at} • ${(bytes / 1024).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} KB`;
      saveNote.textContent = `Cihaz kaydı: ${local ? 'çalışıyor' : 'yazılamadı'} • IndexedDB yedeği: ${idb ? 'çalışıyor' : 'yazılamadı'}${note ? ` • ${note}` : ''}`;
    }
  };
}
