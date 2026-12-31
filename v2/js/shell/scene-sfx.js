/* ============================================================================
 * scene-sfx.js — Hikâye sahnelerinin ses tarifleri. Dosya yoktur: hepsi audio.js'in kurallarıyla osilatör ve gürültüden üretilir.
 * Adlar scenes.json'daki `sfx` anahtarlarıdır; her anahtarın tarifi olduğunu birim testi denetler. Biçim: audio.js → RECIPES.
 * ==========================================================================*/

/* silence: [kaç sn sonra, kaç sn]; bütün ses susar. Tarifin kendisi ondan önce biter. */
const slash = { parts: [['noise', 7200, 2600, 0.13, 0.200, 0, 0.001], ['sine', 2960, 1480, 0.13, 0.070, 0, 0.001], ['sawtooth', 5200, 1900, 0.08, 0.030, 0, 0.001], ['sine', 170, 46, 0.14, 0.150, 0, 0.002]], silence: [0.15, 0.8] };
/* Rüzgâr iki kattır: altta uğultu, üstte ıslık. */
const wind = (low, high, dur, vol) => [['noise', low, low * 1.7, dur, vol, 0, dur * 0.4], ['noise', high, high * 0.6, dur * 0.8, vol * 0.42, dur * 0.12, dur * 0.35]];
/* Kalp: iki boğuk vuruş, `n` kez */
const heart = (n, gap, vol) => Array.from({ length: n }, (_, i) => [['sine', 74, 38, 0.20, vol, i * gap, 0.006], ['sine', 62, 34, 0.24, vol * 0.72, i * gap + 0.24, 0.008]]).flat();
/* Uzun, titreşen metal: birbirine yakın iki ses vuruşur */
const ring = (f, dur, vol, delay = 0) => [['sine', f, f * 0.995, dur, vol, delay, 0.002], ['sine', f * 1.005, f, dur * 0.9, vol * 0.7, delay, 0.002], ['sine', f * 2.76, f * 2.74, dur * 0.5, vol * 0.4, delay, 0.002]];

const RECIPES = {
  /* 500 — Kırık Yemin */
  stone_grind_low: { parts: [['noise', 130, 90, 2.4, 0.150, 0, 0.5], ['noise', 420, 240, 1.6, 0.050, 0.3, 0.4], ['sine', 46, 38, 2.4, 0.090, 0, 0.6]] },
  music_500_drone_start: { parts: [['sine', 73.4, 73.4, 3.4, 0.080, 0, 1.2], ['triangle', 110, 110, 3.3, 0.034, 0.1, 1.4], ['sine', 174.6, 174.6, 3.0, 0.020, 0.4, 1.4]] },
  cloth_rustle_metal_chime: { parts: [['noise', 3400, 1500, 0.34, 0.050, 0, 0.08], ['noise', 2600, 4200, 0.30, 0.042, 0.42, 0.09], ['noise', 3600, 1700, 0.36, 0.036, 0.9, 0.1], ...ring(1318, 1.5, 0.026, 1.3)] },
  heartbeat_tension: { parts: [...heart(3, 0.98, 0.170), ['sawtooth', 55, 82, 3.0, 0.016, 0, 1.6]] },
  reverse_echo_flash: { parts: [0, 1.3, 2.6].flatMap(d => [['noise', 500, 5200, 0.42, 0.070, d, 0.38], ['sine', 220, 660, 0.40, 0.030, d, 0.36]]) },
  sharp_steel_slash_then_08s_dead_silence: slash,
  music_500_tragic_climax: { parts: [['triangle', 220, 220, 2.6, 0.040, 0, 0.3], ['triangle', 261.6, 261.6, 2.8, 0.036, 0.5, 0.4], ['triangle', 329.6, 311.1, 3.2, 0.036, 1.1, 0.5], ['sine', 55, 55, 4.4, 0.090, 0, 0.9]] },
  glass_steel_shatter: { parts: [['noise', 8200, 3000, 0.22, 0.170, 0, 0.001], ['noise', 5200, 6800, 0.50, 0.060, 0.08, 0.01], ['sine', 2637, 2489, 0.7, 0.050, 0, 0.001], ['sine', 3520, 3322, 0.55, 0.034, 0.05, 0.001], ['sine', 4699, 4435, 0.45, 0.024, 0.13, 0.001], ['sine', 98, 40, 0.6, 0.140, 0, 0.003]] },
  deep_wind_music_fade: { parts: [...wind(170, 760, 3.4, 0.110), ['sine', 58, 41, 3.0, 0.070, 0, 0.8]] },
  silence: { parts: [] },
  /* 501 — Sönen Ocak */
  hearth_crackle_chokes_wind_rises: { parts: [...[0, 0.16, 0.29, 0.51, 0.78].map((d, i) => ['noise', 3800 - i * 420, 1500, 0.05, 0.060 - i * 0.009, d, 0.001]), ['noise', 480, 240, 0.9, 0.050, 0, 0.05], ['noise', 260, 520, 1.2, 0.060, 0.4, 0.8]] },
  cold_wind_stone_echo: { parts: [...wind(230, 980, 2.1, 0.100), ['sine', 392, 370, 0.8, 0.012, 0.7, 0.1], ['sine', 392, 370, 0.7, 0.007, 1.1, 0.1]] },
  heavy_anvil_clang: { parts: [['noise', 4200, 2200, 0.05, 0.170, 0, 0.001], ...ring(622, 1.6, 0.080), ['sine', 1720, 1705, 0.9, 0.044, 0, 0.001], ['sine', 104, 46, 0.4, 0.170, 0, 0.002]] },
  /* 750 — İlk Yüzleşme */
  cold_wind_low_hum: { parts: [...wind(180, 700, 1.6, 0.090), ['sine', 65.4, 65.4, 1.5, 0.070, 0, 0.5]] },
  blade_draw_sharp: { parts: [['noise', 2400, 7800, 0.36, 0.110, 0, 0.26], ...ring(2217, 1.0, 0.040, 0.3)] },
  metal_clash_ring: { parts: [['noise', 6400, 3400, 0.07, 0.170, 0, 0.001], ...ring(1174, 1.7, 0.060), ['noise', 3000, 3600, 1.5, 0.026, 0.12, 0.4], ['sine', 180, 60, 0.2, 0.120, 0, 0.002]] },
  muffled_heartbeat: { parts: heart(3, 1.02, 0.190) },
  thin_crystal_chime: { parts: [['sine', 2093, 2093, 1.6, 0.034, 0, 0.004], ['sine', 3136, 3136, 1.2, 0.022, 0.12, 0.004], ['sine', 2637, 2637, 1.4, 0.022, 0.5, 0.004]] },
  heavy_stone_door_shut: { parts: [['noise', 210, 130, 1.2, 0.120, 0, 0.3], ['sine', 78, 30, 0.8, 0.220, 1.15, 0.003], ['noise', 520, 120, 0.5, 0.150, 1.15, 0.002]] },
  /* 1000 — Taht Odası */
  throne_resonance_blade_draw: { parts: [['sine', 49, 49, 3.6, 0.130, 0, 0.9], ['sine', 73.4, 74.2, 3.4, 0.060, 0.2, 1.0], ['sine', 98, 98.6, 3.0, 0.036, 0.4, 1.1], ['noise', 320, 180, 0.4, 0.120, 1.9, 0.002], ['noise', 2200, 7600, 0.40, 0.100, 2.9, 0.3], ...ring(1976, 1.2, 0.036, 3.25)] },
  eclipse_pulse_boom: { parts: [['sine', 92, 26, 1.4, 0.240, 0, 0.003], ['noise', 700, 90, 1.0, 0.150, 0, 0.003], ['sine', 60, 34, 1.0, 0.150, 0.95, 0.004], ['sawtooth', 73.4, 69, 1.8, 0.020, 0.1, 0.4]] },
  crown_crack_soft_piano_motif: { parts: [['noise', 6200, 2400, 0.12, 0.120, 0, 0.001], ['sine', 1568, 1480, 0.5, 0.040, 0, 0.001], ...[[440, 0.9], [523.3, 1.4], [659.3, 1.9], [587.3, 2.7]].flatMap(([f, d]) => [['triangle', f, f, 1.6, 0.036, d, 0.006], ['sine', f * 2, f * 2, 0.8, 0.010, d, 0.004]])] },
  slow_pulse_tone: { parts: [0, 1.5, 3].map(d => ['sine', 110, 104, 1.3, 0.070, d, 0.35]) },
  golden_kintsugi_chime: { parts: [...[523.3, 659.3, 784, 1046.5].flatMap((f, i) => [['sine', f, f, 2.2, 0.040, i * 0.32, 0.01], ['sine', f * 3, f * 3, 0.9, 0.010, i * 0.32, 0.004]]), ['triangle', 261.6, 261.6, 3.0, 0.030, 0, 0.6]] },
  warm_wind_resolve: { parts: [...wind(340, 1200, 3.4, 0.060), ['triangle', 392, 392, 2.8, 0.026, 0.3, 0.8], ['triangle', 523.3, 523.3, 2.6, 0.022, 0.8, 0.8]] },
  cold_night_wind: { parts: wind(200, 1100, 4.0, 0.100) },
  heavy_chain_lock_resonance: { parts: [...[0.2, 0.38, 0.54, 0.72, 0.94].flatMap((d, i) => [['noise', 3600 - i * 260, 1800, 0.07, 0.100, d, 0.001], ['square', 540 - i * 30, 420, 0.07, 0.016, d, 0.001]]), ['sine', 120, 44, 0.7, 0.190, 1.3, 0.003], ...ring(466, 1.8, 0.044, 1.3)] },
  echoing_footsteps: { parts: [0.2, 0.95, 1.7, 2.45, 3.2].flatMap((d, i) => [['noise', 620, 260, 0.10, 0.100 - i * 0.015, d, 0.002], ['noise', 520, 240, 0.12, 0.030 - i * 0.005, d + 0.22, 0.004]]) },
  throne_shatter_deep_collapse: { parts: [['noise', 5200, 1400, 0.3, 0.150, 0, 0.001], ['sine', 84, 24, 2.2, 0.230, 0, 0.004], ['noise', 420, 90, 2.4, 0.150, 0.1, 0.05], ['noise', 1300, 300, 0.4, 0.090, 0.7, 0.003], ['noise', 900, 220, 0.5, 0.080, 1.3, 0.003]] },
  open_sky_wind: { parts: [...wind(280, 1500, 3.8, 0.080), ['sine', 523.3, 523.3, 2.6, 0.012, 0.9, 1.0]] }
};
/* Hepsi acildir: hızlı dokunan oyuncuda yeni adımın sesi, sönmekte olan eskisinden yer alır. */
export const SCENE_SFX = Object.freeze(Object.fromEntries(Object.entries(RECIPES).map(([name, r]) => [name, Object.freeze({ urgent: true, ...r })])));
