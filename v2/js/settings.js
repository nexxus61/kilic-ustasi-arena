/* ============================================================================
 * settings.js — Ayarlar sayfası: grafik kalitesi (gerçek sahneyle), ses, his ve kayıt. Buradaki sahne savaşın çizimidir ve kare
 * sürelerini Otomatik Kalite Koruması'na verir: oyuncu seviyesini savaşa girmeden görür.
 * ==========================================================================*/
import { LEVEL_NAME, showSettings } from './shell/side-screens.js';
import { toast } from './shell/ui.js';
import { runHall } from './practice.js';
import { runTab } from './refuge.js';
import { RESET } from './lines.js';
import { txt } from './core/i18n.js';

/* kit(): sahnedeki kahramanın takımı • saveState(): { stamp, note, detail } • old: v1.3.4'e dönüş bağlantısı • language: { now, pick(dil) } • test: Test Modu (side-screens.js → testCard) • admin: ADMIN düğmesi { on, flip(açık) }, bu sürümde yoksa null • actions: { atlas, restart, remove, readLog } */
export function openSettings({ getSave, kit, quality, audio, feel, saveState, version, old = false, language, test = null, admin = null, onBack, actions, log = () => {} }) {
  let fps = 0, frames = 0, since = 0;
  const screen = showSettings({
    feel: { sound: feel.on('ses'), ambient: feel.on('ortam'), shake: feel.on('sarsinti'), buzz: feel.canBuzz ? feel.on('titresim') : null }, about: { version, old, restart: RESET.settingsButton }, language, test, admin, onBack,
    actions: {
      ...actions, full: feel.full,
      set(name, on) { feel.set(name, on); if (name === 'titresim' && on) feel.buzz(35); },
      choose(id) { quality.choose(id); fps = frames = since = 0; showQuality(); log(LEVEL_NAME[id]); },
      async testAudio() {
        if (!await audio.unlock()) { toast(txt('settings.screen.actions.testAudio')); return; }
        ['vurus', 'kritik', 'clash'].forEach((name, i) => setTimeout(() => audio.play(name), i * 420));
      }
    }
  });
  const showQuality = () => screen.quality(quality.choice(), quality.profile().id, quality.guarded(), fps), showSave = () => screen.save(saveState());
  const stop = runHall(screen.canvas, quality, kit, {
    view: 400, lazy: false,
    onFrame(ms) {
      if (!(ms > 0) || ms > 250) return;
      quality.frame(ms); frames++; since += ms;
      if (since > 1000) { fps = Math.round(frames * 1000 / since); frames = since = 0; quality.settle(); showQuality(); }
    }
  });
  const room = runTab(screen.view, quality, { getSave, more: () => ({ yer: 'ayar' }) }); showQuality(); showSave();
  return { showQuality, showSave, stop() { stop(); room.stop(); } };
}
