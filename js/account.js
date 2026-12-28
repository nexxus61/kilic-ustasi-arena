/* ============================================================================
 * account.js — Hesap penceresi, lobideki bulut durumu etiketi ve kayıt çakışması
 * penceresi. İşin kendisi cloud.js'tedir; bu dosya yalnızca gösterir ve düğmeleri bağlar.
 * ui.js'i import etmez, gerekenleri initAccount() ile alır.
 * ==========================================================================*/
import { save, game, isSandbox } from './state.js';
import {
  cloudInfo, takeNotice, syncNow, resolveConflict, registerEmail, signInEmail, continueWithGoogle,
  setDisplayName, signOut, deleteAccount, OUTDATED_TEXT
} from './cloud.js';
import { withIcons } from './icons.js';

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('tr-TR');
const when = ms => ms > 0
  ? new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : 'Bilinmiyor';

const CONFIRM_DELAY_MS = 900;
const STATUS_TEXT = {
  guest: 'Misafir', synced: '✅ Eşitlendi', offline: '📴 Çevrimdışı', syncing: '🔄 Eşitleniyor', conflict: '⚠️ Seçim Bekliyor',
  outdated: '🚀 Güncelle', error: '⚠️ Kayıt Hatası'
};

let app = null;            // { showScreen, showToast, activeScreenId }
let mode = 'register';     // 'register' | 'signin'
let busy = false;
let deleteStep = 0;        // 0: kapalı, 1: ilk onay, 2: son onay
let deleteReadyAt = 0;     // üst üste dokunuş onayları atlamasın
let shownConflict = null;  // pencerede gösterilen veya ertelenen bulut kopyasının damgası

/* ==================== ORTAK ==================== */
function pill(el, status) {
  el.dataset.state = status;
  el.textContent = STATUS_TEXT[status];
}
function message(text, kind = 'info') {
  const el = $('accMsg');
  el.hidden = !text;
  el.dataset.kind = kind;
  el.textContent = text;
}
/* Aynı anda tek hesap işlemi: sürerken düğmeler kapalıdır. */
async function run(action) {
  if (busy) return null;
  busy = true; message('⏳ Bekle…'); renderAccount();
  let result;
  try { result = await action(); } finally { busy = false; }
  message(result.text, result.ok ? 'ok' : 'error');
  renderAccount();
  return result;
}

/* ==================== HESAP EKRANI ==================== */
function infoText(c) {
  if (!c.configured) return 'Bulut kayıt bu sürümde kapalı. İlerlemen bu cihazda saklanıyor.';
  if (c.status === 'conflict') return 'Bulutta farklı bir kayıt var. Seçim yapana kadar buluta hiçbir şey yazılmaz.';
  if (c.status === 'outdated') return `${OUTDATED_TEXT} Buluttaki kaydın oyunun daha yeni bir sürümünden; o kayıt değişmesin diye güncelleyene kadar ilerlemen yalnızca bu cihazda saklanır.`;
  if (c.status === 'error') return c.saveError;
  const last = c.lastSync ? ` Son eşitleme: ${when(c.lastSync)}.` : '';
  if (c.status === 'offline') return `Sunucuya ulaşılamıyor. İlerlemen bu cihazda güvende, bağlantı gelince eşitlenir.${last}`;
  if (!c.signedIn) return 'Giriş yapmadın. İlerlemen yalnızca bu cihazda saklanıyor.';
  if (c.guest) return `İlerlemen anonim bir misafir hesabında yedekleniyor. Tarayıcı verileri silinirse bu hesaba dönemezsin; hesabını koruma altına al.${last}`;
  return `İlerlemen hesabına kaydediliyor; aynı hesapla başka cihazda devam edebilirsin.${last}`;
}

function renderAuth(c) {
  const registering = mode === 'register', guest = c.signedIn;
  $('authCard').hidden = !c.ready || !c.guest; // bağlantı yokken kimin oturumu olduğu bilinmez
  $('authTitle').textContent = !registering ? '🔑 Hesabına Giriş Yap'
    : guest ? '🛡️ Hesabı Koru (E-posta / Google Bağla)' : '🛡️ Hesap Oluştur';
  $('authDesc').textContent = !registering
    ? 'Daha önce hesap oluşturduysan giriş yap. Buradaki ilerleme hesabındakinden farklıysa hangisiyle devam edeceğini sen seçersin.'
    : guest ? 'E-posta ya da Google bağla; mevcut ilerlemen sıfırlanmadan aynı hesapta devam eder.'
      : 'Bu cihazdaki ilerlemen yeni hesabına kaydedilir.';
  $('tabRegister').textContent = guest ? '🛡️ Hesabı Koru' : '🛡️ Kayıt Ol';
  $('tabRegister').classList.toggle('active', registering);
  $('tabSignIn').classList.toggle('active', !registering);
  $('btnAuthSubmit').textContent = !registering ? 'E-posta ile Giriş Yap' : guest ? 'E-posta ile Koru' : 'E-posta ile Kayıt Ol';
  $('btnGoogle').textContent = registering && guest ? '🔗 Google Hesabı Bağla' : '🔗 Google ile Giriş Yap';
  $('authPassword').autocomplete = registering ? 'new-password' : 'current-password';
}

function renderDelete(c) {
  $('deleteCard').hidden = !c.signedIn;
  if (!c.signedIn) deleteStep = 0;
  $('deleteText').textContent = [
    `${c.guest ? 'Misafir hesabını' : 'Hesabını'} ve buluttaki oyun kaydını kalıcı olarak siler. Bu cihazdaki kayıt kalır; ilerlemeni Ayarlar → Sıfırla ile baştan başlatabilirsin.`,
    '1/2 — Hesabın, görünen adın ve buluttaki kaydın silinecek. Bu işlem geri alınamaz. Devam edilsin mi?',
    `2/2 — SON ONAY: ${c.email || 'Misafir hesabın'} kalıcı olarak silinsin mi?`
  ][deleteStep];
  $('btnDelete').textContent = ['Hesabı Kalıcı Sil', 'Devam Et', '🗑️ Evet, Kalıcı Olarak Sil'][deleteStep];
  $('btnDeleteCancel').hidden = deleteStep === 0;
}

/* Yalnızca metin ve görünürlük günceller; yazılmakta olan form alanlarına dokunmaz. */
export function renderAccount() {
  const c = cloudInfo();
  $('accWho').textContent = c.configured && !c.ready ? '👤 Hesap' : c.guest ? '👤 Misafir' : `👤 ${c.name || 'Hesabın'}`;
  pill($('accCloud'), c.status);
  $('accInfo').textContent = (c.email ? `${c.email} • ` : '') + infoText(c);
  $('btnSyncNow').hidden = !c.configured;
  $('btnSyncNow').textContent = c.status === 'conflict' ? '⚖️ Kayıt Seç' : '🔄 Şimdi Eşitle';
  $('btnSignOut').hidden = c.guest;
  $('nameForm').hidden = !c.signedIn;
  const name = $('nameInput');
  if (document.activeElement !== name && name.dataset.loaded !== c.name) { name.value = c.name; name.dataset.loaded = c.name; }
  renderAuth(c);
  renderDelete(c);
  document.querySelectorAll('#scrAccount button:not([data-back])').forEach(b => { b.disabled = busy; });
  if (performance.now() < deleteReadyAt) $('btnDelete').disabled = true;
}

function setMode(next) { mode = next; message(''); renderAccount(); }

export function openAccount() {
  if (isSandbox()) { app.showToast('⚗️ Sandbox açıkken hesap işlemleri kapalı.'); return; }
  deleteStep = 0;
  message('');
  renderAccount();
  app.showScreen('scrAccount');
}

/* ==================== KAYIT ÇAKIŞMASI ==================== */
/* Kaydın bir bakışta karşılaştırılan özeti; yalnızca sayı içerir. Kayıt kodu onayı da bunu kullanır. */
export function saveFacts(s) {
  return withIcons(`<dl><dt>Bölüm</dt><dd>${s.maxStage}</dd><dt>Altın</dt><dd>${fmt(s.gold)} 🪙</dd>
    <dt>Demirci</dt><dd>Toplam Sv. ${Object.values(s.forge).reduce((a, lv) => a + lv, 0)}</dd>
    <dt>Kostüm</dt><dd>${s.ownedSkins.length}</dd><dt>Rün</dt><dd>${s.runes.length}</dd><dt>Ustalık</dt><dd>${s.masteries.length}</dd>
    <dt>Son güncelleme</dt><dd>${when(s.updatedAt)}</dd></dl>`);
}
function conflictCard(title, s, newer, choice, label) {
  const card = document.createElement('div');
  card.className = 'conflict-card';
  card.dataset.choice = choice;
  card.innerHTML = `<h4>${title}</h4>${newer ? '<span class="newer">🕒 Daha yeni</span>' : '<span class="newer off">Daha eski</span>'}
    ${saveFacts(s)}<button class="btn-buy" type="button">${label}</button>`;
  card.querySelector('button').onclick = () => choose(choice);
  return card;
}
/* Pencere savaşın üstüne açılmaz: çevrimiçi olunca bulunan çakışma lobiye dönünce sorulur. */
export function refreshConflict(force = false) {
  const { conflict } = cloudInfo();
  const modal = $('conflictModal');
  if (!conflict) { shownConflict = null; modal.classList.remove('active'); return; }
  if (game.mode !== 'lobby' || isSandbox() || (!force && shownConflict === conflict.stamp)) return;
  shownConflict = conflict.stamp;
  const localNewer = save.updatedAt >= conflict.remote.updatedAt;
  $('conflictPair').replaceChildren(
    conflictCard('📱 Bu Cihazdaki Kayıt', save, localNewer, 'local', 'Bunu Kullan'),
    conflictCard('☁️ Buluttaki Kayıt', conflict.remote, !localNewer, 'cloud', 'Bunu Kullan')
  );
  if (!modal.classList.contains('active')) openedFrom = document.activeElement;
  modal.classList.add('active');
  modal.scrollTop = 0;
  $('btnConflictLater').focus({ preventScroll: true }); // Enter'a basılı kalmış parmak bir kayıt seçmesin
}
let openedFrom = null;
function closeConflict() {
  $('conflictModal').classList.remove('active');
  openedFrom?.focus({ preventScroll: true });
}
/* Pencere açıkken klavye arkadaki lobiye geçmez: Esc seçimi erteler, Tab üç düğme arasında gezer. */
function conflictKeys(e) {
  const modal = $('conflictModal');
  if (!modal.classList.contains('active') || $('askModal').classList.contains('active') || (e.code !== 'Escape' && e.code !== 'Tab')) return;
  e.preventDefault(); e.stopPropagation();
  if (e.code === 'Escape') { if (!e.repeat) $('btnConflictLater').click(); return; }
  const list = [...modal.querySelectorAll('button')], at = list.indexOf(document.activeElement);
  list[(at + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
}
async function choose(choice) {
  closeConflict();
  const result = await resolveConflict(choice);
  shownConflict = null;
  app.showToast(result.ok ? `✅ ${result.text}` : `⚠️ ${result.text}`);
  refreshAccount();
}

/* ==================== TAZELEME ==================== */
/* Bulut durumu değiştikçe ve lobi her tazelendiğinde çağrılır. */
export function refreshAccount() {
  const c = cloudInfo();
  $('lbAccount').textContent = c.guest ? '👤 Hesap' : `👤 ${c.name || 'Hesabın'}`;
  pill($('lbCloud'), c.status);
  if (app.activeScreenId() === 'scrAccount') renderAccount();
  refreshConflict();

  const notice = game.mode === 'lobby' ? takeNotice() : null;
  if (!notice) return;
  if (notice.kind === 'ok') { app.showToast(notice.text); return; }
  mode = notice.kind === 'google-taken' ? 'signin' : mode;
  openAccount();
  message(notice.kind === 'google-taken'
    ? `${notice.text} O hesapla devam etmek için aşağıdan “Google ile Giriş Yap”a bas; kayıtların farklıysa hangisini kullanacağını seçersin.`
    : notice.text, 'error');
}

/* ==================== BAĞLANTILAR ==================== */
export function initAccount(hooks) {
  app = hooks;
  $('btnAccount').onclick = openAccount;
  $('tabRegister').onclick = () => setMode('register');
  $('tabSignIn').onclick = () => setMode('signin');
  $('authShow').onchange = e => { $('authPassword').type = e.target.checked ? 'text' : 'password'; };

  $('authForm').onsubmit = async e => {
    e.preventDefault();
    const email = $('authEmail').value.trim(), password = $('authPassword').value;
    const action = mode === 'register' ? registerEmail : signInEmail;
    const result = await run(() => action(email, password));
    if (!result) return;
    if (result.ok) { $('authForm').reset(); $('authPassword').type = 'password'; }
    else if (result.taken) {
      setMode('signin');
      message('Bu e-posta zaten başka bir hesaba ait. Şifresini yazıp giriş yapabilirsin; kayıtların farklıysa hangisini kullanacağını seçersin.', 'error');
    }
  };
  $('btnGoogle').onclick = () => run(() => continueWithGoogle(mode === 'register'));
  $('nameForm').onsubmit = e => { e.preventDefault(); $('nameInput').blur(); run(() => setDisplayName($('nameInput').value)); };
  $('btnSyncNow').onclick = async () => {
    if (cloudInfo().conflict) { refreshConflict(true); return; }
    const result = await run(syncNow);
    if (result?.conflict) refreshConflict(true);
  };
  $('btnSignOut').onclick = () => run(signOut);
  $('btnDeleteCancel').onclick = () => { deleteStep = 0; renderAccount(); };
  $('btnDelete').onclick = async () => {
    if (deleteStep < 2) {
      deleteStep++;
      deleteReadyAt = performance.now() + CONFIRM_DELAY_MS;
      renderAccount();
      setTimeout(renderAccount, CONFIRM_DELAY_MS + 20);
      return;
    }
    deleteStep = 0;
    await run(deleteAccount);
  };
  window.addEventListener('keydown', conflictKeys, { capture: true });
  $('btnConflictLater').onclick = () => {
    closeConflict();
    app.showToast('Seçim yapana kadar buluta yazılmaz. 👤 Hesap ekranından seçebilirsin.');
  };
}
