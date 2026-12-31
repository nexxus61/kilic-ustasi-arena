/* ============================================================================
 * main.js — v2'nin giriş noktası: kapı, kayıt, ayarlar ve sayfanın yaşam döngüsü. Oyunun ekranlarını lobby.js yönetir.
 * Kapı açılmadan menü kurulmaz ve cihaza hiçbir şey yazılmaz.
 * ==========================================================================*/
import { ADMIN_MODE, SAVE_KEY, SETTINGS_KEY, V2_VERSION } from './shell/config.js';
import { SESSION_KEY, checkAdmin, sameUser } from './shell/gate.js';
import { createStore } from './shell/store.js';
import { hasTraces, installWorker, wipeTraces } from './shell/traces.js';
import { createQuality } from './shell/quality.js';
import { createAudio } from './shell/audio.js';
import { createAmbience } from './shell/ambience.js';
import { createMusic } from './shell/music.js';
import { createInput } from './shell/input.js';
import { bindLifecycle } from './shell/lifecycle.js';
import { within } from './shell/wait.js';
import { createFeel } from './shell/feel.js';
import { createBack } from './shell/back.js';
import { ask, loadStyle, toast } from './shell/ui.js';
import { showChecking, showLocked, showRemoved } from './shell/screens.js';
import { openSettings } from './settings.js';
import { openBest, openSave, resetSave } from './core/save.js';
import { plainOf } from './core/gear.js';
import { testSave } from './core/testbed.js';
import { EMBLEMS, ENDINGS, HEROES, stranded } from './core/story.js';
import { emblemArt } from './shell/emblem.js';
import { RESET, SCORE } from './lines.js';
import { renew } from './practice.js';
import { createDirector } from './director.js';
import { createLobby } from './lobby.js';
import { freshFeats } from './profile-room.js';
import { createBand } from './shell/feat-band.js';
import { previewAd } from './shell/ad-screen.js';
import { detect, isLang, lang, onLang, setLang, txt } from './core/i18n.js';

const SCOPE = new URL('./', window.location.href).href;
const sw = navigator.serviceWorker; // desteklenmiyorsa veya bağlantı güvenli değilse undefined
const browser = { sw, caches: window.caches, idb: window.indexedDB, scope: SCOPE };
const storage = (() => { try { return window.localStorage; } catch { return null; } })(); // çerezler kapalıysa erişim hata verir
const reload = () => window.location.reload();
const askRemove = () => ask(txt('main.askRemove'), txt('main.askRemove.2'), txt('main.askRemove.3'));

const AHEAD = () => txt('main.AHEAD');

/* ==================== DİL ==================== */
/* Kapıdan önce sorulur: tercih yalnızca okunur, yazan yine depodur. Seçim yoksa cihazın dili, o da Türkçe değilse İngilizce. */
const chosen = () => { try { return JSON.parse(storage.getItem(SETTINGS_KEY)).dil; } catch { return ''; } };
const dress = () => { document.documentElement.lang = lang(); document.title = txt('app.title'); };
setLang(detect(chosen(), navigator.languages?.length ? navigator.languages : [navigator.language])); dress(); onLang(dress);

/* ==================== KAPI ==================== */
async function enter() {
  showChecking(txt('main.enter'), reload);
  const result = await checkAdmin({ storage, fetch: window.fetch.bind(window), online: () => navigator.onLine !== false });
  if (result.sonuc !== 'admin') { await lock(result.sonuc, enter); return; }
  showChecking(txt('main.enter.2'), reload);
  try { await startShell(result.userId); } catch (err) { console.info(txt('main.enter.3'), err); await lock('acilamadi', reload); }
}
async function lock(reason, onRetry) {
  const remove = async () => { if (await askRemove()) showRemoved(await wipeTraces({ storage, ...browser }), reload); };
  showLocked(reason, { onRetry, onRemove: await hasTraces({ storage, ...browser }) ? remove : null });
}
/* Geri tuşuyla bellekten dönen sayfa donduğu andaki hâliyle gelir; bağlantıları kapalıdır, baştan yüklenir. */
window.addEventListener('pageshow', e => { if (e.persisted) reload(); });

/* ==================== KABUK ==================== */
async function startShell(userId) {
  const worker = installWorker(sw, SCOPE);
  let save = null, panel = null, lobby = null, admin = null, deep = false, alive = true; // alive: v2 bu sayfada hâlâ kurulu
  const probe = {}; // Admin'in savaşa ve sayfalara geçici müdahalesi; boşken hiçbir şey değişmez
  let real = null, trial = null; // Test Modu açıkken gerçek kayıt burada bekler, `save` saklanmayan kopyadır
  let ahead = false; // kaydı daha yeni bir v2 yazmış: sıfırlanmadıkça üstüne yazılmaz

  const store = createStore({
    storage, idb: window.indexedDB,
    onExternal(data) { const taken = adopt(data); if (taken) toast(txt('main.startShell.store.onExternal')); return taken; },
    onWiped() { stop(); showRemoved({ sw: true, onbellek: true, yerel: true, veritabani: true }, reload); }
  });
  const { log } = store;
  window.addEventListener('error', e => log.write('hata', e.message));
  window.addEventListener('unhandledrejection', e => log.write('hata', e.reason?.message || e.reason));

  const audio = createAudio(), input = createInput();
  const quality = createQuality({ settings: store.settings, onChange() { lobby?.fight()?.restyle(); panel?.showQuality(); } });
  const feel = createFeel({ settings: store.settings, audio, onChange: () => ambience.sync() }), ambience = createAmbience({ audio, on: () => feel.on('ses') && feel.on('ortam') });
  const music = createMusic({ audio, get: window.fetch.bind(window), ready: () => !!sw?.controller, ...SCORE }), director = createDirector({ audio, music, quality, ambience, onShift: () => lobby?.fight()?.hushPeril() });
  const saveState = () => ({ stamp: store.stamp(), note: ahead ? AHEAD() : '', detail: txt('main.startShell.saveState.detail', { a: store.diag.bytes, b: store.diag.local, c: store.diag.idb, d: audio.state() }) });

  function take(opened) {
    ahead = opened.durum === 'ileri';
    log.write('kayit', opened.sorunlar.length ? txt('main.startShell.take', { a: opened.sorunlar.slice(0, 8).join(', ') }) : opened.durum);
    return opened.save;
  }
  /* Açılamayan kopya alınmaz: bellekteki ilerleme kalır. */
  function adopt(data) { const opened = openSave(data, Date.now()); if (opened.durum === 'yeni') return false; if (real) { real = take(opened); return true; } save = take(opened); renew(); panel?.showSave(); lobby?.refresh(); return true; }

  const opened = openBest(await store.load(), Date.now());
  const broken = opened.sira !== 0 && store.setAside(); // üstüne yazılmadan önce
  store.keep(opened.sira);
  if (broken) { // en yeni kopya bozuk: ham hâli saklanır, sağlam yedek yoksa oyuncuya sorulur
    log.write('kayit', opened.sira > 0 ? txt('main.startShell') : txt('main.startShell.2'));
    if (opened.sira > 0) toast(txt('main.startShell.3'));
    else if (!await ask(txt('main.startShell.4'), txt('main.startShell.5'), txt('main.startShell.6')) && !save) { store.leave(); await lock('kayit_bozuk', reload); return; }
  }
  save ||= take(opened); // soru açıkken geç gelen yedek okunduysa asıl kayıt odur
  const band = createBand({ quiet: () => !lobby || lobby.quiet(), onShow: () => audio.play('ulti_hazir') });
  /* Kayıt yazılırken dolan başarımlar da aynı yazmaya girer; bant Test Modu'nda da çıkar ama orada hiçbir şey yazılmaz. */
  const persist = (force = false) => { renew(); const fresh = freshFeats(save); if (fresh.length) { log.write('oyun', txt('main.startShell.persist', { a: fresh.map(x => x.ad).join(', ') })); band.push(fresh); } return !ahead && !real && store.save(save, force); };
  if (stranded(save) && !ahead) { store.setAside(); save = resetSave(save, Date.now()); log.write('kayit', txt('main.startShell.7')); toast(txt('main.startShell.8')); persist(true); }
  if (opened.durum !== 'tamam') persist();

  /* Cihazın ayarı silinmiş, kayıt duruyorsa tercih kayıttan döner. */
  const spoken = store.settings.get('dil'); if (!isLang(spoken) && isLang(save.dilTercihi)) { store.settings.set('dil', save.dilTercihi); setLang(save.dilTercihi); }
  /* Oyuncunun seçimi hem cihaza hem kayda yazılır ve cihazın dilini ezer. */
  function chooseLang(id) { setLang(id); store.settings.set('dil', id); for (const s of [save, real]) if (s) s.dilTercihi = id; persist(true); log.write('ayar', id); audio.play('dokun'); if (admin) { admin.stop(); admin = null; startAdmin(); } }

  /* ==================== OYUN ==================== */
  /* Test Modu: istenen bölüme gelmiş bir kopyayla oynanır. Açıkken hiçbir şey yazılmaz; çıkınca, sayfa yenilenince de, gerçek kayıt geri gelir. */
  function startTest(set) { real ||= save; trial = set; save = testSave(real, set); renew(); log.write('test', txt('main.startShell.startTest', { a: set.bolum, b: set.son ? ` • ${set.son}` : '' })); lobby.open(); }
  function endTest() { if (!real) return; save = real; real = trial = null; renew(); toast(txt('main.startShell.endTest')); lobby.open(); }
  const testPanel = () => ({ on: !!real, set: trial || { bolum: save.enBolum + 1, kahraman: save.hikaye.seciliKarakter || 'alaz', tam: false, son: '' }, heroes: Object.entries(HEROES).map(([id, h]) => [id, h.ad]), ends: Object.entries(ENDINGS).map(([id, e]) => [id, e.ad]), start: startTest, stop: endTest });
  async function restart() {
    if (real) { toast(txt('main.startShell.restart')); return; }
    if (!await ask(RESET.step1Title, RESET.step1Body, RESET.step1Confirm) || !await ask(RESET.step2Title, RESET.step2Body, RESET.step2Confirm)) return;
    ahead = false;
    save = resetSave(save, Date.now()); persist(true);
    log.write('kayit', txt('main.startShell.restart.2'));
    lobby.open(); // kahramansız kayıt açılışa düşer
  }
  /* Motor Odası ancak istenince iner: oyunun açılışını ağırlaştırmaz, oradaki bir hata oyunu durduramaz. */
  async function openAtlas() {
    try {
      const [{ openRoom }] = await Promise.all([import('./atlas-room.js'), loadStyle('./css/atlas.css')]);
      if (panel) openRoom({ getSave: () => save, quality, audio, feel, director, visit: lobby.visit, onBack: openSettingsPage, onHome: lobby.open });
    } catch (e) { log.write('hata', e?.message || e); toast(txt('main.startShell.openAtlas')); }
  }
  /* ADMIN çekmecesi de ayrı iner. Ayarlar'dan kapatılırsa düğmesi hiçbir ekranda durmaz ve açık hileler söner. */
  async function startAdmin() {
    if (!ADMIN_MODE || admin || store.settings.get('admin') === false) return;
    try {
      const [{ createAdmin }] = await Promise.all([import('./atlas-admin.js'), loadStyle('./css/admin.css')]); if (!alive || admin) return;
      admin = createAdmin({
        getSave: () => save, own: () => real || save, testing: () => !!real, amend(next) { save = next; persist(true); panel?.showSave(); }, restore(next) { real = trial = null; ahead = false; save = next; persist(true); }, store: store.vault,
        lobby, band, director, audio, ambience, music, feel, quality, probe, onShift: on => back.set(on || deep), get: window.fetch.bind(window), ready: () => !!sw?.controller, log: text => log.write('admin', text)
      });
    } catch (e) { log.write('hata', e?.message || e); }
  }
  function flipAdmin(on) { store.settings.set('admin', on); if (on) startAdmin(); else { admin?.stop(); admin = null; } }
  function openSettingsPage() {
    panel = openSettings({ getSave: () => save, kit: () => plainOf(save), quality, audio, feel, saveState, version: V2_VERSION, old: true, language: { now: lang(), pick(id) { chooseLang(id); openSettingsPage(); document.querySelector(`[data-k="dil-${id}"]`)?.focus({ preventScroll: true }); } }, onBack: lobby.open, test: testPanel(), admin: ADMIN_MODE ? { on: store.settings.get('admin') !== false, flip: flipAdmin } : null, actions: { atlas: openAtlas, restart, remove, readLog: () => log.read(20) }, log: text => log.write('kalite', text) });
    lobby.visit(null, () => { panel?.stop(); panel = null; });
  }
  async function remove() {
    if (!await askRemove()) return;
    await within(worker, 3000); // kurulum sürerken silinirse kayıt geri gelirdi
    stop();
    showRemoved(await wipeTraces({ store, storage, ...browser }), reload);
  }
  function stop() { alive = false; band.stop(); admin?.stop(); admin = null; back.set(false); lobby?.stop(); lobby = panel = null; audio.suspend(); }

  const back = createBack(() => !!admin?.shut() || !!lobby?.back());
  lobby = createLobby({
    getSave: () => save, persist, notice: () => (real ? txt('main.startShell.notice') : ahead ? AHEAD() : ''), settings: store.settings, input, audio, ambience, quality, feel, director, log: text => log.write('oyun', text),
    onLanguage: chooseLang, onSettings: openSettingsPage, probe, playAd: previewAd, // gerçek reklam ağı gelince yalnızca bu işlev değişir
    onScreen(on) { deep = on; back.set(on); }
  });
  lobby.open(); startAdmin();
  setTimeout(() => { if (alive) Object.values(EMBLEMS).forEach(emblemArt); }, 2000); // henüz görülmemiş simge de önbelleğe girsin: internetsiz açılan sahnede eksik kalırdı

  /* ==================== YAŞAM DÖNGÜSÜ ==================== */
  input.listen(window, () => !!lobby?.fight()?.active()); // menüde ve duraklatmada tuşlar sayfanındır
  bindLifecycle({
    onHide() { lobby?.fight()?.pause(); input.clear(); audio.suspend(); store.flush(); },
    onLeave() { audio.suspend(); store.leave(); },
    onShow() {
      if (!alive) return;
      if (!sameUser(storage, userId)) { reload(); return; } // bu sırada v1'de çıkış yapıldı
      store.wake(); store.checkExternal(); audio.resume(); panel?.showSave();
    },
    onTouch() { if (feel.on('ses')) audio.unlock(); }
  });
  window.addEventListener('storage', e => {
    if (!alive) return;
    if ((e.key === null || e.key === SESSION_KEY) && !sameUser(storage, userId)) reload();
    else if (e.key === SAVE_KEY) store.checkExternal();
  });
  log.write('acilis', txt('main.startShell.9', { a: opened.durum }));
  store.flush().then(() => panel?.showSave());
}

enter();
