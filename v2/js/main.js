/* ============================================================================
 * main.js — v2'nin giriş noktası: kapı, kayıt, menü ve savaşın açılıp kapanması. Kabuğu (shell/) ve çekirdeği (core/)
 * yalnızca bu dosya ile fight.js birlikte tanır. Kapı açılmadan menü kurulmaz ve cihaza hiçbir şey yazılmaz.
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
import { LEVELS, TRIALS } from './core/tuning.js';
import { openSave, recordKey, recordResult, resetSave } from './core/save.js';
import { startFight } from './fight.js';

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
  let save = null, panel = null, preview = null, fight = null, alive = true; // alive: v2 bu sayfada hâlâ kurulu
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
  const quality = createQuality({ settings: store.settings, onChange() { fight?.restyle(); preview?.refresh(); showQuality(); } });
  let stats = { fps: null, ratio: 1, count: 0 };
  const showQuality = () => panel?.quality(quality.choice(), quality.profile().id, quality.guarded(), stats);
  const showSave = () => panel?.save({ stamp: store.stamp(), bytes: store.diag.bytes, local: store.diag.local, idb: store.diag.idb, note: ahead ? 'kayıt daha yeni bir sürümden, salt okunur' : '' });

  function open(raw) {
    const opened = openSave(raw, Date.now());
    ahead = opened.durum === 'ileri';
    log.write('kayit', opened.sorunlar.length ? `onarıldı: ${opened.sorunlar.slice(0, 8).join(', ')}` : opened.durum);
    return opened;
  }
  function adopt(data) { save = open(data).save; showSave(); panel?.refresh(); }

  const [newest] = await store.load();
  const opened = open(newest);
  save = opened.save;
  const persist = (force = false) => !ahead && store.save(save, force);
  if (opened.durum !== 'tamam') persist();

  /* ==================== SAVAŞ ==================== */
  function play({ trial, level }) {
    preview?.stop(); preview = panel = null;
    window.scrollTo(0, 0);
    log.write('savas', `${trial} ${level} başladı`);
    fight = startFight({
      trial, level, seed: Date.now() % 2147483647, input, audio, quality,
      onResult(w) {
        const better = recordResult(save, w); persist();
        log.write('savas', `${trial} ${level} ${w.phase === 'won' ? 'bitti' : `oda ${w.room + 1}`} • ${Math.round(w.time)} sn • darbe ${JSON.stringify(w.tally.by)} • kusursuz ${w.tally.perfect}`);
        return better && !ahead ? 'Yeni en iyi sonucun!' : '';
      },
      onLeave() { fight = null; openPanel(); }
    });
  }
  const best = (trial, level) => {
    const r = save.deneme[recordKey(trial, level)], rooms = TRIALS[trial].rooms.length;
    return !r?.oda ? `${rooms} oda` : r.sure ? `Bitti • ${(r.sure / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn` : `En iyi: ${r.oda} / ${rooms} oda`;
  };
  const known = (list, id, fallback) => (Object.hasOwn(list, id ?? '') ? id : fallback);

  /* ==================== MENÜ ==================== */
  async function testAudio() {
    const ok = await audio.unlock();
    panel?.audio(audio.state());
    if (!ok) { toast('Ses açılamadı. Sayfaya dokunup yeniden dene.'); return; }
    ['vurus', 'kritik', 'clash'].forEach((name, i) => setTimeout(() => audio.play(name), i * 420));
  }
  async function restart() {
    if (!await ask('Test baştan başlasın mı?', 'v2\'deki test ilerlemen silinir ve geri alınamaz. Grafik ayarın kalır. v1.3.4\'teki ilerlemene dokunulmaz.', 'Evet, baştan başlat')) return;
    ahead = false;
    save = resetSave(save, Date.now()); persist(true);
    log.write('kayit', 'baştan başlatıldı');
    showSave(); panel?.refresh(); toast('Test baştan başladı.');
  }
  async function remove() {
    if (!await askRemove()) return;
    await within(worker, 3000); // kurulum sürerken silinirse kayıt geri gelirdi
    stop();
    showRemoved(await wipeTraces({ store, storage, ...browser }), reload);
  }
  function choose(id) { quality.choose(id); log.write('kalite', LEVEL_NAME[id]); }
  function stop() { alive = false; fight?.stop(); preview?.stop(); fight = panel = preview = null; audio.suspend(); }

  function openPanel() {
    const names = list => Object.fromEntries(Object.entries(list).map(([id, v]) => [id, v.ad]));
    panel = showPanel({
      trials: names(TRIALS), levels: names(LEVELS), record: best,
      picked: { trial: known(TRIALS, store.settings.get('deneme'), 'karma'), level: known(LEVELS, store.settings.get('zorluk'), 'kolay') },
      actions: { play, pick(p) { store.settings.set('deneme', p.trial); store.settings.set('zorluk', p.level); }, choose, testAudio, restart, remove, readLog: () => log.read(20) }
    });
    preview = createPreview(panel.canvas, quality, s => { stats = s; showQuality(); });
    showQuality(); showSave(); panel.audio(audio.state());
  }
  openPanel();

  /* ==================== YAŞAM DÖNGÜSÜ ==================== */
  input.listen(window, () => !!fight?.active()); // menüde ve duraklatmada tuşlar sayfanındır
  bindLifecycle({
    onHide() { fight?.pause(); input.clear(); audio.suspend(); store.flush(); },
    onLeave() { audio.suspend(); store.leave(); },
    onShow() {
      if (!alive) return;
      if (!sameUser(storage, userId)) { reload(); return; } // bu sırada v1'de çıkış yapıldı
      store.wake(); store.checkExternal(); audio.resume(); showSave();
    },
    onTouch() { audio.unlock().then(() => panel?.audio(audio.state())); }
  });
  window.addEventListener('storage', e => {
    if (!alive) return;
    if ((e.key === null || e.key === SESSION_KEY) && !sameUser(storage, userId)) reload();
    else if (e.key === SAVE_KEY) store.checkExternal();
  });
  log.write('acilis', `kapı açık, kayıt ${opened.durum}`);
  store.flush().then(showSave);
}

enter();
