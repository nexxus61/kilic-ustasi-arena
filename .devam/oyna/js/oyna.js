/* oyna.js — Deneme sayfasının girişi. Oyundaki main.js'in yerini tutar: kapı, hesap ve bulut yoktur; oyun dosyaları aynıdır. */
import { V2_VERSION } from './shell/config.js';
import { createAudio } from './shell/audio.js';
import { createInput } from './shell/input.js';
import { createQuality } from './shell/quality.js';
import { createFeel } from './shell/feel.js';
import { createBack } from './shell/back.js';
import { ask, toast } from './shell/ui.js';
import { openSave, resetSave } from './core/save.js';
import { openSettings } from './settings.js';
import { createLobby } from './lobby.js';

const KEY = 'kua2_deneme_sayfasi';
const stored = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
let stamp = Number(stored.damga) || 0, local = true;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(stored)); } catch { local = false; /* ilerleme bu açılışta kalır */ } };
const settings = { get: k => stored[k], set(k, v) { stored[k] = v; keep(); } };
const persist = () => { stored.damga = stamp = Date.now(); keep(); };
stored.save = openSave(stored.save, Date.now()).save;

let lobby = null, panel = null;
const audio = createAudio(), input = createInput(), quality = createQuality({ settings, onChange() { lobby?.fight()?.restyle(); panel?.showQuality(); } }), feel = createFeel({ settings, audio });
const saveState = () => ({ stamp, note: local ? '' : 'Bu tarayıcı kayda izin vermiyor: sayfayı kapatınca ilerlemen silinir.', detail: `ses: ${audio.state()}` });
async function restart() {
  if (!await ask('İlerlemen silinsin mi?', 'Bölümlerin, altının, Demirci seviyelerin, ustalığın ve antrenman sonuçların silinir. Geri alınamaz. Ayarların kalır.', 'Evet, sil')) return;
  stored.save = resetSave(stored.save, Date.now()); persist(); toast('Yeni bir başlangıç. Yol açık olsun!'); lobby.open();
}
const back = createBack(() => !!lobby.back());
lobby = createLobby({
  getSave: () => stored.save, persist, notice: () => '', settings, input, audio, quality, feel, log() {},
  onSettings() { panel = openSettings({ quality, audio, feel, saveState, version: V2_VERSION, old: false, onBack: lobby.open, actions: { restart }, log() {} }); lobby.visit(null, () => { panel?.stop(); panel = null; }); },
  onScreen: deep => back.set(deep)
});

input.listen(window, () => !!lobby.fight()?.active());
document.addEventListener('visibilitychange', () => { if (document.hidden) { lobby.fight()?.pause(); input.clear(); audio.suspend(); } else audio.resume(); });
for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, () => { if (feel.on('ses')) audio.unlock(); }, { capture: true, passive: true });
lobby.open();
