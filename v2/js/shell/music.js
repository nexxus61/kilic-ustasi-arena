/* ============================================================================
 * music.js — İki ana özel müzik dosyası. Dosya klasörde yoksa, inmezse veya çözülemezse müzik yoktur, o kadar: hiçbir işlev hata fırlatmaz, kimse beklemez.
 * Dosya adları denenerek bulunur; sonradan eklenen dosya için kod değişmez. Klasörün kuralları: assets/audio/README.md
 * ==========================================================================*/

/* audio: audio.js • get(adres): fetch • ready(): sorulabilir mi (olmayan dosyayı sw.js sessizce karşılar; o yokken sormak konsola 404 yazardı) • dir, types: klasör ve sırayla denenecek uzantılar */
export function createMusic({ audio, get, ready = () => true, dir, types }) {
  const tracks = new Map(), loaded = {}; let want = null, live = null;
  async function load(id) {
    for (const type of types) {
      try { const r = await get(`${dir}${id}${type}`); if (!r.ok || r.status === 204) continue; const sound = await audio.decode(await r.arrayBuffer()); if (sound) return sound; } catch { /* ağ yok: sonraki tür */ }
    }
    return null;
  }
  /* Önceden indirir. Bir parça oturumda bir kez aranır; ses henüz açılmadıysa hiç aranmaz, sonra yeniden sorulur. */
  function prepare(id) {
    if (!tracks.has(id) && ready() && !['yok', 'bekliyor'].includes(audio.state())) tracks.set(id, load(id).then(sound => (loaded[id] = sound)));
    return tracks.get(id) || Promise.resolve(null);
  }
  function stop(sec = 1.2) { want = null; live?.sound.stop(sec); live = null; }
  return {
    prepare(id) { prepare(id); }, stop,
    /* Çalan parça sürer, yalnızca yüksekliği değişir. İnmesi süren parça inince başlar, vazgeçildiyse başlamaz. */
    play(id, level) {
      want = { id, level }; if (live?.id === id) { live.sound.level(level); return; }
      live?.sound.stop(); live = null; const start = sound => { if (live || want?.id !== id) return; const on = audio.loop(sound, want.level); if (on) live = { id, sound: on }; };
      if (id in loaded) start(loaded[id]); else prepare(id).then(start);
    },
    playing: () => live?.id || ''
  };
}
