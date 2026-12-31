/* ============================================================================
 * feel.js — Ses, sarsıntı, titreşim ve tam ekran: oyuncunun bu cihaz için seçtiği his. Kayda girmez.
 * ==========================================================================*/
const DEFAULTS = { ses: () => true, ortam: () => true, sarsinti: () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches, titresim: () => true };

/* settings: { get, set } • onChange(): bir tercih değişti */
export function createFeel({ settings, audio, onChange = () => {} }) {
  const canBuzz = typeof navigator.vibrate === 'function' && window.matchMedia('(any-pointer: coarse)').matches; // iOS'ta yoktur
  const on = name => { const v = settings.get(name); return typeof v === 'boolean' ? v : DEFAULTS[name](); };
  audio.mute(!on('ses'));
  /* Bütün düğmelerin hafif tıkı. Hamle düğmeleri savaşın kendi sesini çalar. */
  document.addEventListener('click', e => { if (e.target.closest?.('button:not(.act), summary, a')) audio.play('dokun'); });
  return {
    on, canBuzz,
    set(name, value) { settings.set(name, value); if (name === 'ses') { audio.mute(!value); if (value) audio.unlock(); } onChange(name); },
    buzz(pattern) { if (canBuzz && on('titresim')) try { navigator.vibrate(pattern); } catch { /* tarayıcı izin vermedi */ } },
    /* Tam ekran: yüklü uygulamada ve iPhone'da gerekmez veya yoktur; o zaman null. */
    full: document.fullscreenEnabled && !window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
      ? () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}) : null
  };
}
