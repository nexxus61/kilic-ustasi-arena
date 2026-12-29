/* ============================================================================
 * main.js — v2'nin giriş noktası. Kabuğu (shell/) ve çekirdeği (core/) tanıyan tek dosya: ikisini yalnızca ports.js'teki
 * arayüzlerle birbirine bağlar. Kapı açılmadan panel kurulmaz ve cihaza hiçbir şey yazılmaz.
 * ==========================================================================*/
import { SAVE_KEY } from './shell/config.js';
import { SESSION_KEY, checkAdmin, sameUser } from './shell/gate.js';
import { createStore } from './shell/store.js';
import { hasTraces, installWorker, wipeTraces } from './shell/traces.js';
import { createQuality } from './shell/quality.js';
import { createAudio } from './shell/audio.js';
import { createInput } from './shell/input.js';
import { bindLifecycle } from './shell/lifecycle.js';
import { within } from './shell/wait.js';
import { createPreview } from './shell/preview.js';
import { LEVEL_NAME, ask, showChecking, showLocked, showPanel, showRemoved, toast } from './shell/screens.js';
import { SAFE_POINTS, SHELL, SYSTEMS, contractProblems } from './core/contract.js';
import { createCore } from './core/core.js';
import { openSave, resetSave } from './core/save-schema.js';

const SCOPE = new URL('./', window.location.href).href;
const sw = navigator.serviceWorker; // desteklenmiyorsa veya bağlantı güvenli değilse undefined
const browser = { sw, caches: window.caches, idb: window.indexedDB, scope: SCOPE };
const storage = (() => { try { return window.localStorage; } catch { return null; } })(); // çerezler kapalıysa erişim hata verir
const reload = () => window.location.reload();
const askRemove = () => ask('v2 bu cihazdan kaldırılsın mı?', 'Test ilerlemen, grafik ayarın ve v2 dosyaları silinir. v1.3.4\'teki ilerlemen ve hesabın aynen kalır.', 'Evet, kaldır');

/* ==================== KAPI ==================== */
async function enter() {
  showChecking('Admin yetkisi doğrulanıyor…', reload);
  const result = await checkAdmin({ storage, fetch: window.fetch.bind(window), online: () => navigator.onLine !== false });
  if (result.sonuc !== 'admin') { await lock(result.sonuc, enter); return; }
  showChecking('Kayıt açılıyor…', reload);
  try { await startShell(result.userId); } catch (err) { console.info('v2 açılamadı:', err); await lock('acilamadi', reload); }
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
  let core = null, panel = null, preview = null;
  let ahead = false; // kaydı daha yeni bir v2 yazmış: sıfırlanmadıkça üstüne yazılmaz

  const store = createStore({
    storage, idb: window.indexedDB,
    onExternal(data) { adopt(data); toast('Daha yeni kayıt yüklendi.'); },
    onWiped() { stop(); showRemoved({ sw: true, onbellek: true, yerel: true, veritabani: true }, reload); }
  });
  const { log } = store;
  window.addEventListener('error', e => log.write('hata', e.message));
  window.addEventListener('unhandledrejection', e => log.write('hata', e.reason?.message || e.reason));

  const audio = createAudio(), input = createInput();
  const quality = createQuality({ settings: store.settings, onChange() { preview?.refresh(); showQuality(); } });
  let stats = { fps: null, ratio: 1, count: 0 };
  const showQuality = () => panel?.quality(quality.choice(), quality.profile().id, quality.guarded(), stats);
  const showSave = () => panel?.save({ stamp: store.stamp(), bytes: store.diag.bytes, local: store.diag.local, idb: store.diag.idb, note: ahead ? 'kayıt daha yeni bir sürümden, salt okunur' : '' });

  function open(raw) {
    const opened = openSave(raw, Date.now());
    ahead = opened.durum === 'ileri';
    log.write('kayit', opened.sorunlar.length ? `onarıldı: ${opened.sorunlar.slice(0, 8).join(', ')}` : opened.durum);
    return opened;
  }
  function adopt(data) { if (core) core.replaceSave(open(data).save); showSave(); }

  const [newest] = await store.load();
  const opened = open(newest);
  core = createCore({
    save: opened.save,
    ports: { audio, input, log, store: { save: data => !ahead && store.save(data) } }
  });
  /* Faz A: 12 sistem boş iskelet olarak takılır. Sonraki fazlarda her biri kendi dosyasıyla gelir. */
  for (const { id } of SYSTEMS) core.attach({ id });
  for (const name of SAFE_POINTS) core.bus.on(SHELL, name, () => { core.persist(); showSave(); });
  if (opened.durum !== 'tamam' && !ahead) store.save(core.save);

  /* ==================== PANEL ==================== */
  async function testAudio() {
    const ok = await audio.unlock();
    panel.audio(audio.state());
    if (!ok) { toast('Ses açılamadı. Sayfaya dokunup yeniden dene.'); return; }
    ['vurus', 'kritik', 'clash'].forEach((name, i) => setTimeout(() => audio.play(name), i * 420));
  }
  async function restart() {
    if (!await ask('Test baştan başlasın mı?', 'v2\'deki test ilerlemen silinir ve geri alınamaz. Grafik ayarın kalır. v1.3.4\'teki ilerlemene dokunulmaz.', 'Evet, baştan başlat')) return;
    ahead = false;
    core.replaceSave(resetSave(core.save, Date.now()));
    store.save(core.save, true);
    log.write('kayit', 'baştan başlatıldı');
    showSave(); toast('Test baştan başladı.');
  }
  async function remove() {
    if (!await askRemove()) return;
    await within(worker, 3000); // kurulum sürerken silinirse kayıt geri gelirdi
    stop();
    showRemoved(await wipeTraces({ store, storage, ...browser }), reload);
  }
  function choose(id) { quality.choose(id); log.write('kalite', LEVEL_NAME[id]); }
  function stop() { preview?.stop(); panel = null; audio.suspend(); }

  panel = showPanel({
    systems: SYSTEMS.map(s => ({ ad: s.ad, takili: core.attached.includes(s.id) })),
    problems: contractProblems(),
    actions: { choose, testAudio, restart, remove, readLog: () => log.read(20) }
  });
  preview = createPreview(panel.canvas, quality, s => { stats = s; showQuality(); });
  showQuality(); showSave(); panel.audio(audio.state());

  /* ==================== YAŞAM DÖNGÜSÜ ==================== */
  input.listen(window, () => false); // Faz A'da savaş yok: tuşlar sayfanındır
  bindLifecycle({
    onHide() { input.clear(); audio.suspend(); core.persist(); store.flush(); },
    onLeave() { audio.suspend(); core.persist(); store.leave(); },
    onShow() {
      if (!panel) return;
      if (!sameUser(storage, userId)) { reload(); return; } // bu sırada v1'de çıkış yapıldı
      store.wake(); store.checkExternal(); audio.resume(); showSave();
    },
    onTouch() { audio.unlock().then(() => panel?.audio(audio.state())); }
  });
  window.addEventListener('storage', e => {
    if (!panel) return;
    if ((e.key === null || e.key === SESSION_KEY) && !sameUser(storage, userId)) reload();
    else if (e.key === SAVE_KEY) store.checkExternal();
  });
  log.write('acilis', `kapı açık, kayıt ${opened.durum}`);
  store.flush().then(showSave);
}

enter();
