/* ============================================================================
 * tests/v2.sahne.test.mjs — Sahne Yönetmeni: zaman çizelgesi, "Atla" kuralı, ses tarifleri, eksik müzik, ilk oynanış ve tekrar ayrımı, dört final.
 * Çizim burada denenmez, yalnızca her adımın çiziminin var olduğuna bakılır; sahnelerin kendisi tarayıcıda oynatılır.
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PACE, canSkip, createTimeline, paceOf } from '../v2/js/core/timeline.js';
import { freshSave, clearRoom, openSave } from '../v2/js/core/save.js';
import { ENDINGS, SCENES, THRONE, chooseEnding, dueScene, lobbyOf, oathState, seeScene } from '../v2/js/core/story.js';
import { testSave } from '../v2/js/core/testbed.js';
import { readPack } from './v2.paket.mjs';
import { SCORE, isStaged, oathText, replaysOf, scriptOf, sealCards, sealShelf, trackOf } from '../v2/js/lines.js';
import { SCENE_SFX } from '../v2/js/shell/scene-sfx.js';
import { createAudio } from '../v2/js/shell/audio.js';
import { createMusic } from '../v2/js/shell/music.js';

const PACK = readPack('scenes'), copy = x => JSON.parse(JSON.stringify(x)), read = f => readFileSync(new URL(`../v2/${f}`, import.meta.url), 'utf8');
const RAW = Object.values(PACK.scenes).flatMap(s => [s, ...Object.values(s.endings || {})]), BEATS = RAW.flatMap(s => s.beats);
const at = (n, hero = 'alaz', son = '') => testSave(freshSave(1), { bolum: n, kahraman: hero, son }), clear = (s, n) => clearRoom(s, n, 1, null);

/* ==================== ZAMAN ÇİZELGESİ ==================== */
const reel = (secs, more = {}) => { const log = [], line = createTimeline(secs.map(duration => ({ duration })), { onBeat: i => log.push(i), onEnd: s => log.push(s ? 'atlandı' : 'bitti'), ...more }); return { log, line }; };
test('çizelge: adımlar süreyle kendiliğinden, dokunuşla hemen ilerler; sonu bir kez bildirilir', () => {
  const { log, line } = reel([1, 2, 1]); line.start(); line.start(); assert.deepEqual(log, [0]); line.tick(0.9); assert.deepEqual(log, [0]); line.tick(0.2); assert.deepEqual(log, [0, 1]); assert.ok(Math.abs(line.time() - 0.1) < 1e-9, 'artan süre kaybolmaz');
  assert.ok(line.tap()); assert.deepEqual(log, [0, 1, 2]); assert.equal(line.time(), 0); assert.ok(line.tap()); assert.deepEqual(log, [0, 1, 2, 'bitti']); assert.equal(line.tap(), false); line.tick(9); assert.equal(line.skip(), false); assert.equal(log.length, 4); assert.equal(line.at(), 2, 'son adım ekranda kalır');
});
test('çizelge: "Atla"sı olmayan ilk izleyişi yalnızca zorla isteyen (Admin) bitirir', () => {
  const { log, line } = reel([1, 1]); line.start(); assert.equal(line.skip(), false); assert.deepEqual(log, [0]); assert.ok(line.skip(true)); assert.deepEqual(log, [0, 'atlandı']); assert.equal(line.skip(true), false);
  assert.match(read('js/director.js'), /onSkip: \(\) => skip\(\)/, 'düğmenin olayı "zorla" sayılmasın'); assert.match(read('js/director.js'), /function onEnd\(skipped\) \{ if \(choice\) \{/, 'karar atlanmaz');
});
test('çizelge: kare hızı ne olursa olsun sahne aynı sürede biter; uzun bir kare birkaç adımı geçer', () => {
  const total = 6.5; for (const dt of [1 / 120, 1 / 60, 1 / 24, 0.1]) { const { log, line } = reel([1, 0.2, 2.3, 3]); line.start(); let t = 0; while (!line.done()) { line.tick(dt); t += dt; } assert.ok(Math.abs(t - total) <= dt + 1e-6, `${dt}: ${t}`); assert.deepEqual(log, [0, 1, 2, 3, 'bitti']); }
  const { log, line } = reel([1, 1, 1]); line.start(); line.tick(2.5); assert.deepEqual(log, [0, 1, 2]);
});
test('Atla: ilk izleyişte yoktur, yeniden izlerken ve Admin önizlemesinde vardır; savaştan taşan basış ilk sözü yutmaz', () => {
  assert.deepEqual([canSkip(), canSkip({ isReplay: false, isAdminPreview: false }), canSkip({ isReplay: true }), canSkip({ isAdminPreview: true })], [false, false, true, true]);
  assert.deepEqual(PACK.meta.engineRules.skipButton, { firstPlay: false, replayFromArchive: true, adminPreview: true });
  const first = reel([1, 1], { skippable: false, lock: 0.5 }); first.line.start(); assert.equal(first.line.skip(), false); assert.equal(first.line.tap(), false); first.line.tick(0.6); assert.ok(first.line.tap()); assert.deepEqual(first.log, [0, 1]); assert.equal(first.line.tap(), false, 'kilit her karede yeniden başlar: çift dokunuş iki söz yutmaz');
  const again = reel([1, 1], { skippable: true }); again.line.start(); assert.ok(again.line.skip()); assert.deepEqual(again.log, [0, 'atlandı']);
  assert.match(read('js/shell/stage-screen.js'), /skippable && keyed\(button\(txt\('stageScreen\.showStage\.box'\)/, 'düğme ilk izleyişte DOM\'da hiç yoktur');
});

test('tempo: her kare en az 2,2 sn durur ve sözü okunacak kadar kalır; dokunan da her kareyi en az kilit + kararma kadar görür', () => {
  const ids = [...Object.keys(SCENES).filter(isStaged), ...Object.keys(ENDINGS).map(id => `son-${id}`)];
  for (const hero of ['alaz', 'sera']) for (const id of ids) for (const b of scriptOf(at(760, hero), id).beats) { const s = paceOf(b); assert.ok(s >= 2.2 && s >= b.duration, `${id} ${b.visual}: ${s}`); if (b.text) assert.ok(b.text.length / (s - 2 * PACE.fade) <= 21, `${id}: "${b.text}" ${s} sn'de okunmaz`); }
  const shots = scriptOf(at(600), 'ihanet500').beats.map(b => ({ duration: paceOf(b) })); assert.ok(PACE.lock >= 0.8 && PACE.fade > 0);
  for (const hz of [30, 60, 120, 144]) { // her karede basan sabırsız oyuncu: ekran hızı kareleri çabuklaştırmaz
    let n = 0, t = 0, mark = 0; const stays = [], line = createTimeline(shots, { lock: PACE.lock, fade: PACE.fade, onBeat: i => { if (i) stays.push(t - mark); mark = t; } }); line.start(); while (!line.done() && n++ < 1e5) { t += 1 / hz; line.tick(1 / hz); line.tap(); }
    assert.equal(stays.length, shots.length - 1); for (const s of stays) assert.ok(s >= PACE.lock + PACE.fade - 1 / hz - 1e-6 && s < 1.3, `${hz} Hz: ${s}`);
  }
});
test('geçiş: kare kararıp açılarak değişir, dokunuş da kararmayı başlatır; zifirde başlayan kesik açılmayı beklemez, karar karesi kararmaz', () => {
  const { log, line } = reel([3, 3, 3], { lock: 0.8, fade: 0.4 }); line.start(); assert.equal(line.veil(), 1); line.tick(0.2); assert.ok(Math.abs(line.veil() - 0.5) < 1e-9); line.tick(0.4); assert.equal(line.veil(), 0); assert.equal(line.ready(), false); line.tick(0.3); assert.ok(line.ready());
  assert.ok(line.tap()); assert.deepEqual(log, [0], 'dokunuş kareyi kesmez'); assert.equal(line.ready(), false); line.tick(0.2); assert.ok(Math.abs(line.veil() - 0.5) < 1e-9); line.tap(); line.tick(0.2 + 1e-9); assert.deepEqual(log, [0, 1]); assert.ok(line.veil() > 0.99, 'yeni kare karanlıktan açılır');
  let worst = 0, last = line.veil(); for (let i = 0; i < 600 && !line.done(); i++) { line.tick(0.01); if (!line.done()) { worst = Math.max(worst, Math.abs(line.veil() - last)); last = line.veil(); } } assert.ok(worst < 0.06, `kararma sıçradı: ${worst}`);
  const cut = createTimeline([{ duration: 3, sharp: true }], { fade: 0.4 }); cut.start(); assert.equal(cut.veil(), 0); const verdict = reel([2], { fade: 0.4, stay: true, lock: 0.8 }); verdict.line.start(); verdict.line.tick(1.9); assert.equal(verdict.line.veil(), 0); assert.ok(verdict.line.tap()); assert.deepEqual(verdict.log, [0, 'bitti']);
  const src = read('js/director.js'); assert.match(src, /line\.tick\(dt\)/); assert.match(src, /\(ms - last\) \/ 1000/, 'süre kare sayısından değil saatten gelir'); assert.deepEqual(BEATS.filter(b => /blackout/.test(b.visual)).length, 2);
});

/* ==================== METİN, GÖRÜNTÜ, SES ==================== */
test('sahneler scenes.json\'dan birebir okunur: her söz, süre ve görüntü yerindedir, adlar konmuştur', () => {
  const ids = Object.entries(SCENES).filter(([id]) => isStaged(id)).map(([id]) => id); assert.deepEqual(ids, ['ihanet500', 'lobi501', 'yuzlesme750', 'kacis750', 'giris1000', 'faz1000', 'final1000']);
  const all = [...ids, ...Object.keys(ENDINGS).map(id => `son-${id}`)]; assert.ok(!isStaged('acilis') && !isStaged('cag2') && !isStaged('son-yok'));
  for (const hero of ['alaz', 'sera']) {
    const got = all.flatMap(id => scriptOf(at(760, hero), id).beats); assert.equal(got.length, BEATS.length); assert.deepEqual(got.map(b => [b.duration, b.visual, b.sfx]), BEATS.map(b => [b.duration, b.visual, b.sfx]));
    got.forEach((b, i) => { assert.doesNotMatch(b.text + b.ad + b.title, /[{}]|undefined|null/, b.visual); assert.equal(!!b.text, !!BEATS[i].text); if (!BEATS[i].text.includes('{')) assert.equal(b.text, BEATS[i].text); });
  }
  assert.equal(scriptOf(at(600), 'ihanet500').beats.at(-1).title, 'İKİNCİ KİTAP: KIRIK YEMİN'); assert.equal(scriptOf(at(600), 'lobi501').beats.at(-1).label, 'Yasak Ocak'); assert.equal(scriptOf(at(1000, 'sera'), 'giris1000').beats[0].ad, 'Taçlı Alaz');
  const { cards, warning } = sealCards(); assert.deepEqual(cards.map(c => c.ad), ['AFFET', 'İNFAZ ET', 'SÜRÜNDÜR / MÜHÜRLE', 'REDDET / MÜHÜR KIRAN']); assert.deepEqual(cards.map(c => c.id), Object.keys(ENDINGS)); assert.match(warning, /Geri alınamaz/);
  for (const id of Object.keys(ENDINGS)) assert.equal(scriptOf(at(1000), `son-${id}`).beats.reduce((t, b) => t + b.duration, 0), 8, `${id}: kapanış 8 sn`);
});
test('her adımın çizimi vardır ve savaşın kendi çizimlerini kullanır', () => {
  const src = read('js/view/stage.js'), shots = [...src.slice(src.indexOf('const SHOTS'), src.indexOf('export const VISUALS')).matchAll(/^  (\w+): \['(\w*)'/gm)].map(m => m[1]); assert.deepEqual(shots, [...new Set(BEATS.map(b => b.visual))]);
  for (const f of ['arena.js', 'heroes.js', 'sanctuary.js']) assert.match(src, new RegExp(`from './${f}'`)); assert.doesNotMatch(src, /shadowBlur|\bskin: '#/);
});
test('ses: her sfx anahtarının tarifi vardır; büyük kesikten sonra bütün ses 0,8 sn tam susar', async () => {
  assert.deepEqual(Object.keys(SCENE_SFX).sort(), [...new Set(BEATS.map(b => b.sfx))].sort());
  for (const [id, r] of Object.entries(SCENE_SFX)) { assert.ok(r.parts.length <= 24, id); for (const [type, from, to, dur, vol, delay = 0, attack = 0.008] of r.parts) assert.ok(['noise', 'sine', 'triangle', 'square', 'sawtooth'].includes(type) && from > 0 && to > 0 && dur > 0 && vol > 0 && vol <= 0.25 && delay >= 0 && attack < dur, id); }
  const cut = SCENE_SFX.sharp_steel_slash_then_08s_dead_silence; assert.equal(cut.silence[1], 0.8); for (const [,, , dur,, delay = 0] of cut.parts) assert.ok(delay + dur <= cut.silence[0] + 1e-9, 'kesik, sessizlikten önce biter');
  const { Context, made } = fakeAudio(), a = createAudio({ hidden: () => false, Context }); await a.unlock(); const g = made[0].gains[0].gain; g.log.length = 0; assert.ok(a.play('sharp_steel_slash_then_08s_dead_silence'));
  const down = g.log.find(x => x.v === 0), up = g.log.findLast(x => x.v > 0); assert.ok(up.t - down.t >= 0.8, 'sessizlik'); assert.ok(up.v > 0.5, 'ses geri gelir');
  for (const id of Object.keys(SCENE_SFX)) { made[0].currentTime += 0.2; assert.ok(a.play(id), id); }
});
test('ses: yarıda kesilen sahnenin uzun sesleri söner, yarım kalan sessizlik kalkar; biten sese dokunulmaz', async () => {
  const { Context, made } = fakeAudio(), a = createAudio({ hidden: () => false, Context }); a.fade(); assert.equal(made.length, 0, 'dokunuşsuz bağlam kurulmaz'); await a.unlock(); const c = made[0], master = c.gains[0].gain; assert.ok(a.play('sharp_steel_slash_then_08s_dead_silence')); c.currentTime += 0.1; assert.ok(a.play(Object.keys(SCENE_SFX).find(id => SCENE_SFX[id].parts.some(p => p[3] > 1.5))));
  master.value = 0.2; master.log.length = 0; const voices = c.gains.slice(1).map(g => g.gain), before = voices.map(g => g.log.length); a.fade(0.25); assert.ok(master.log.at(-1).v > 0.5, 'ana ses geri gelir'); assert.ok(master.log.at(-1).t - c.currentTime <= 0.05);
  const faded = voices.filter((g, i) => g.log.length > before[i]); assert.ok(faded.length); for (const g of faded) assert.deepEqual(g.log.at(-1), { v: 0, t: c.currentTime + 0.25 }); assert.match(read('js/director.js'), /if \(cut\) audio\.fade\(\)/);
});
test('boss eşiğinde sahneye kesilen savaş duraklatılamaz: menüye çıkan kaçışı kaçırırdı', () => { const f = read('js/fight.js'), pause = f.slice(f.indexOf('function pause()'), f.indexOf('function resume()')); assert.match(pause, /if \(!running \|\| cut \|\| isOver\(w\)\) return;/); });
function fakeAudio() {
  const param = () => { const p = { value: 0, log: [], cancelScheduledValues() {}, setValueAtTime(v, t) { p.log.push({ v, t }); }, linearRampToValueAtTime(v, t) { p.log.push({ v, t }); }, exponentialRampToValueAtTime() {} }; return p; }, made = [];
  class Context {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.gains = []; this.music = []; made.push(this); }
    node() { return { gain: param(), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {}, disconnect() {}, start() {}, stop() {} }; }
    createGain() { const n = this.node(); this.gains.push(n); return n; } createDynamicsCompressor() { return this.node(); } createOscillator() { return this.node(); } createBiquadFilter() { return this.node(); }
    createBufferSource() { const n = this.node(), { music } = this; n.start = () => { if (n.loop && n.buffer?.song) music.push(n); }; n.stop = () => { n.stopped = true; }; return n; } createBuffer() { return { getChannelData: () => new Float32Array(16) }; }
    async decodeAudioData(b) { if (!b.byteLength) throw new Error('bozuk'); return { song: b.byteLength }; }
    async resume() { this.state = 'running'; this.onstatechange?.(); } async suspend() { this.state = 'suspended'; this.onstatechange?.(); }
  }
  return { Context, made };
}
const settle = () => new Promise(r => setTimeout(r, 0));
test('müzik yoksa sahne takılmaz: eksik dosya, kopuk ağ, bozuk dosya, kapalı ses ve bağlamsız cihaz hata fırlatmaz', async () => {
  const gone = async () => ({ ok: false, status: 404 }), empty = async () => ({ ok: true, status: 204, arrayBuffer: async () => new ArrayBuffer(0) }), cut = async () => { throw new TypeError('ağ yok'); }, junk = async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) });
  for (const get of [gone, empty, cut, junk]) { const { Context, made } = fakeAudio(), audio = createAudio({ hidden: () => false, Context }); await audio.unlock(); const m = createMusic({ audio, get, ...SCORE }); assert.equal(m.play(SCORE.betrayal, 0.5), undefined, 'beklenecek söz vermez'); await settle(); await settle(); assert.equal(m.playing(), ''); m.play(SCORE.betrayal, 0.2); m.stop(); assert.equal(made[0].music.length, 0); }
  let asked = 0; const never = createMusic({ audio: createAudio({ hidden: () => false, Context: null }), get: async () => { asked++; }, ...SCORE }); never.prepare(SCORE.throne); never.play(SCORE.throne, 1); await settle(); never.stop(); assert.equal(asked, 0, 'çalamayacak cihaz indirmez');
  const { Context } = fakeAudio(), a = createAudio({ hidden: () => false, Context }); await a.unlock(); const shy = createMusic({ audio: a, get: async () => { asked++; }, ready: () => false, ...SCORE }); shy.play(SCORE.throne, 1); assert.equal(asked, 0, 'eksik dosya konsola 404 yazmasın');
});
test('müzik dosyası klasöre konunca kendiliğinden bulunur: ogg, mp3, webm sırayla; vazgeçilen parça sonradan başlamaz', async () => {
  for (const type of SCORE.types) {
    const { Context, made } = fakeAudio(), audio = createAudio({ hidden: () => false, Context }), asked = []; await audio.unlock();
    const m = createMusic({ audio, get: async url => { asked.push(url); return url.endsWith(type) ? { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } : { ok: false, status: 404 }; }, ...SCORE });
    m.prepare(SCORE.throne); await settle(); await settle(); m.play(SCORE.throne, 0.5); assert.equal(m.playing(), SCORE.throne, 'inmiş parça beklemeden başlar'); m.play(SCORE.throne, 0.2); assert.equal(made[0].music.length, 1, 'aynı parça baştan başlamaz'); assert.equal(asked.at(-1), `./assets/audio/stage1000_throne${type}`);
    m.stop(); assert.ok(made[0].music[0].stopped); assert.equal(m.playing(), ''); m.play(SCORE.betrayal, 1); m.stop(); await settle(); await settle(); assert.equal(made[0].music.length, 1);
  }
  assert.deepEqual([trackOf(''), trackOf('stage500_betrayal').id, trackOf('stage1000_throne_phase2').id, trackOf('stage1000_throne_quiet').id], [null, SCORE.betrayal, SCORE.throne, SCORE.throne]); for (const s of Object.values(PACK.scenes)) if (s.musicHook) assert.ok([SCORE.betrayal, SCORE.throne].includes(trackOf(s.musicHook).id));
  assert.match(read('sw.js'), /assets\/audio\//); assert.match(read('sw.js'), /status: 204/);
});

/* ==================== İLK OYNANIŞ VE TEKRAR ==================== */
test('500: zaferde kitap, sığınak ve bayrak tek yazmada döner, hiçbir şey eksilmez; sahne yarıda kalırsa yeniden sorulur, tekrar oynanışta açılmaz', () => {
  const s = at(500); s.altin = 4321; const was = copy(s); clear(s, 500); assert.deepEqual([s.hikaye.kitap, s.hikaye.lobiDurumu, s.hikaye.ihanetGecildi, s.hikaye.kopru], [2, 'bos', true, true]);
  for (const k of ['altin', 'kirik', 'demirci', 'ustalik', 'runler', 'tilsim', 'ulti', 'kostum']) assert.deepEqual(s[k], was[k], k);
  const back = openSave(copy(s)).save; assert.equal(dueScene(back, 'temiz', 500), 'ihanet500', 'sayfa sahnede kapandı'); assert.equal(lobbyOf(back), 'sicak'); assert.ok(seeScene(back, 'ihanet500')); assert.equal(lobbyOf(back), 'bos');
  clear(back, 500); assert.equal(dueScene(back, 'temiz', 500), ''); assert.equal(dueScene(back, 'oda', 500), '');
});
test('501: sığınağın sönüşü bir kez oynar ve kayda geçer', () => {
  const s = at(500); clear(s, 500); assert.equal(dueScene(s, 'lobi'), ''); seeScene(s, 'ihanet500'); assert.equal(dueScene(s, 'lobi'), 'lobi501'); assert.equal(s.hikaye.lobiDonusumuGoruldu, false); assert.ok(seeScene(s, 'lobi501')); assert.equal(s.hikaye.lobiDonusumuGoruldu, true); assert.equal(dueScene(s, 'lobi'), '');
  const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.equal(o.save.hikaye.lobiDonusumuGoruldu, true);
});
test('750 ve 1000: girişi ve eşiği ilk oynanışta sorulur, bölüm geçilince bir daha sorulmaz; düşen oyuncu girişi yeniden izlemez', () => {
  for (const [n, door, sill] of [[750, 'yuzlesme750', 'kacis750'], [1000, 'giris1000', 'faz1000']]) {
    const s = at(n); assert.deepEqual([dueScene(s, 'oda', n), dueScene(s, 'esik', n), dueScene(s, 'oda', n - 1)], [door, sill, '']); seeScene(s, door); assert.deepEqual([dueScene(s, 'oda', n), dueScene(s, 'esik', n)], ['', sill]);
    clear(s, n); assert.deepEqual([dueScene(s, 'oda', n), dueScene(s, 'esik', n)], ['', '']); assert.ok(s.hikaye.sahne[door] && s.hikaye.sahne[sill]);
    const old = copy(s); delete old.hikaye.sahne[sill]; old.v = 10; assert.equal(openSave(old).save.hikaye.sahne[sill], true, 'eski kayıt geçtiği bölümün sahnesini borçlu kalmaz');
  }
  const s = at(750); clear(s, 750); assert.equal(s.enBolum, 750); assert.equal(s.hikaye.ilkYuzlesmeGecildi, true);
});
test('final: dört yolun her biri kalıcıdır, sığınağı çevirir, rafı açar; ortağın gölgesi yalnızca affedince döner', () => {
  for (const hero of ['alaz', 'sera']) for (const id of Object.keys(ENDINGS)) {
    const s = at(THRONE, hero); clear(s, THRONE); assert.equal(dueScene(s, 'temiz', THRONE), 'final1000'); assert.equal(sealShelf(s), null); assert.equal(oathText(s, 'yargi').golge, ''); assert.equal(dueScene(openSave(copy(s)).save, 'temiz', THRONE), 'final1000', 'seçmeden kapanan sayfa yeniden sorar');
    assert.ok(chooseEnding(s, id)); const back = openSave(copy(s)).save; assert.equal(dueScene(back, 'temiz', THRONE), '', 'seçince kapanan sayfa bir daha sormaz'); assert.ok(seeScene(s, 'final1000'));
    for (const x of [s, back]) { assert.deepEqual([x.hikaye.finalSecimi, x.hikaye.lobiDurumu, x.hikaye.sahne.final1000], [id, `final_${id}`, true]); for (const other of Object.keys(ENDINGS)) assert.equal(chooseEnding(x, other), false); assert.deepEqual(sealShelf(x).items.filter(i => i.on).map(i => i.id), [id]); }
    assert.equal(oathState(s), id === 'affet' ? 'onarilmis' : 'kirik'); assert.equal(!!oathText(s, 'yargi').golge, id === 'affet'); clear(s, THRONE); assert.equal(s.hikaye.finalSecimi, id); assert.equal(dueScene(s, 'temiz', THRONE), '');
  }
});

/* ==================== OYUNA BAĞLANIŞI ==================== */
async function stageOf(save) {
  globalThis.document ??= { body: {}, getElementById: () => ({}), createElement: () => ({}), createElementNS: () => ({}), documentElement: {} }; globalThis.window ??= { matchMedia: () => ({ matches: false }) };
  const { createScenes } = await import('../v2/js/scenes.js'), shown = [], log = []; let live = null;
  const director = { active: () => !!live, play(s, roll, o = {}) { shown.push([roll.join('+'), { ...o }]); live = o; return { close() { live = null; } }; }, stop() { live = null; }, skip() {}, tune(n, due) { log.push([n, due]); } }, end = () => { const o = live; live = null; o.then?.(false); };
  return { shown, log, end, run: createScenes({ getSave: () => save, persist() { save.yazildi = (save.yazildi || 0) + 1; }, audio: { play() {} }, director, visit() {} }) };
}
test('ilk oynanış Atla\'sız açılır ve bitince yazılır; yeniden izleme Atla\'lıdır, kayda tek harf yazmaz', async () => {
  const s = at(500); clear(s, 500); const { run, shown, end } = await stageOf(s); let went = 0; assert.ok(run.hushed(500)); run.interlude('temiz', 500)(() => went++); assert.equal(shown[0][0], 'ihanet500'); assert.ok(!shown[0][1].isReplay && !shown[0][1].isAdminPreview); assert.ok(s.hikaye.kopru); assert.equal(went, 0); end(); assert.equal(went, 1); assert.equal(s.hikaye.kopru, false); assert.equal(run.hushed(500), false);
  const e = at(1000, 'sera', 'affet'), was = JSON.stringify(e), re = await stageOf(e); for (const x of replaysOf(e)) { re.run.replay(x.id); assert.ok(re.shown.at(-1)[1].isReplay, x.id); assert.ok(!re.shown.at(-1)[1].choice, 'yeniden izleme sormaz'); re.end(); } re.run.replay('acilis'); re.run.replay('son-infaz');
  assert.deepEqual(re.shown.map(x => x[0]), ['ihanet500', 'lobi501', 'yuzlesme750+kacis750', 'giris1000+faz1000+final1000', 'son-affet']); assert.equal(JSON.stringify(e), was); assert.equal(re.run.hushed(1000), false); for (const an of ['oda', 'esik', 'temiz']) for (const n of [500, 750, 1000]) assert.equal(re.run.interlude(an, n), null, `${an} ${n}: tekrar saf düellodur`);
});
test('karar ertelenirse o oturumda menü sormaz, yeni oturumda sorar; borç kalır', async () => {
  const s = at(THRONE); clear(s, THRONE); const { run, shown, end } = await stageOf(s); let back = 0; run.interlude('temiz', THRONE)(() => back++); while (shown.at(-1)[0] !== 'final1000') end(); const { choice } = shown.at(-1)[1]; assert.equal(choice.cards.length, 4); assert.match(choice.warning, /Geri alınamaz/); run.stop(); choice.onLater(); assert.equal(back, 1); assert.equal(s.hikaye.finalSecimi, null);
  const n = shown.length; run.menu(() => {}); while (run.active()) end(); assert.ok(!shown.slice(n).some(x => x[0] === 'final1000')); const next = await stageOf(s); next.run.menu(() => {}); assert.equal(next.shown.at(-1)[0], 'final1000');
});
test('savaş: sahneye giden savaşta kontroller kilitlidir, kayıt sahneden önce yazılır', () => {
  const src = read('js/fight.js'); assert.match(src, /step\(w, cut \? undefined : input\)/); assert.ok(src.indexOf('onRoom(w, e.bolum, e.iz)') < src.indexOf('hushed(e.bolum)')); assert.match(src, /e\.type === 'kacis' \|\| e\.type === 'faz'/);
  assert.doesNotMatch(read('js/director.js'), /persist|seeScene|chooseEnding|setItem/, 'Sahne Yönetmeni kayda dokunmaz'); assert.doesNotMatch(read('js/atlas-story.js'), /\bpersist\b/);
});
