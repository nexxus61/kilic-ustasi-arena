/* ============================================================================
 * tests/v1.3.3.test.mjs — v1.3.3 sıfır bağımlılıklı Node birim testleri.
 * Çalıştırma: node --test tests/v1.3.3.test.mjs
 * (Canlı Supabase'e hiçbir ağ isteği atılmaz; sw.js ASSETS listesine eklenmez.)
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* ==================== MİNİMAL TARAYICI ORTAMI (DOM + STORAGE) ==================== */
const storage = new Map();
globalThis.localStorage = {
  getItem: k => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: k => { storage.delete(k); },
  clear: () => { storage.clear(); }
};
globalThis.sessionStorage = {
  _m: new Map(),
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); }
};

function stubCtx2d() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, rect: noop, fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    clearRect: noop, drawImage: noop, translate: noop, rotate: noop, scale: noop, setTransform: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, fillText: noop, strokeText: noop, clip: noop,
    setLineDash: noop, createRadialGradient: () => grad, createLinearGradient: () => grad,
    measureText: () => ({ width: 0 })
  }, { get: (t, p) => (p in t ? t[p] : noop) });
}
function stubEl(tag = 'div') {
  return {
    tagName: tag.toUpperCase(),
    width: 800, height: 600,
    style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext: () => stubCtx2d(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    addEventListener() {}, removeEventListener() {},
    setAttribute() {}, querySelector: () => null, querySelectorAll: () => []
  };
}

globalThis.window = {
  name: '',
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { origin: 'http://localhost:8000', pathname: '/kilic-ustasi-arena/', href: 'http://localhost:8000/kilic-ustasi-arena/' },
  history: { state: null, replaceState() {} },
  matchMedia: () => ({ matches: false }),
  addEventListener() {}, removeEventListener() {},
  fetch: async () => { throw new Error('Test ortamında gerçek ağ isteği yasak'); }
};
globalThis.matchMedia = globalThis.window.matchMedia;
Object.defineProperty(globalThis, 'navigator', {
  value: { onLine: true, vibrate: () => false },
  configurable: true
});
globalThis.document = {
  hidden: false,
  body: stubEl('body'),
  getElementById: id => stubEl(id === 'gameCanvas' ? 'canvas' : 'div'),
  createElement: tag => stubEl(tag),
  addEventListener() {}
};
globalThis.Path2D = class Path2D {
  rect() {} moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} bezierCurveTo() {} quadraticCurveTo() {} addPath() {}
};
globalThis.ResizeObserver = class ResizeObserver { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 1;

/* Ortam kurulduktan sonra oyun modüllerini dinamik olarak yükle */
const { AD_LIMITS, resolveCut } = await import('../js/data.js');
const { INTROS } = await import('../js/intros.js');
const state = await import('../js/state.js');
const gameMod = await import('../js/game.js');
const cloud = await import('../js/cloud.js');

const {
  save, game, player, RANKED_CARD_CAP,
  freshRunBuffs, openRunCards, applyRunCard, runCardCount,
  resolveNow, hurtMult, resolveText, noteLoss, undoLoss, noteWin, resetLosses,
  adsLeft, useAd, localTodayStr, todayStr, clearServerDay,
  dailyClaimed, ensureDailyReset, readRun, saveRun, restampRun
} = state;
const { bindUi, startStage, startMirror, clearChoices, revive, doubleClearGold, leaveBattle } = gameMod;
const { bindCloud, validateDisplayName, displayNameErrorText, saveErrorText, fetchServerDay, syncServerDay } = cloud;

function resetState() {
  localStorage.clear();
  clearServerDay();
  game.rankedMode = false;
  leaveBattle();
  resetLosses();
  save.gold = 0;
  save.maxStage = 50;
  save.masteries = [];
  save.runes = [];
  save.ultId = null;
  save.seenIntros = INTROS.map(x => x.id);
  save.lastDailyDate = '';
  save.questDate = localTodayStr();
  save.quests = { kills: 5, stages: 1, combo: 8 };
  save.questsClaimed = {};
  save.adUse = { date: localTodayStr(), double: 0, revive: 0 };
  game.isMirror = false;
  game.stage = 10;
  game.losses = 0;
  game.runBuffs = freshRunBuffs();
  game.earnedGold = 100;
  game.lastClearBonus = 100;
  game.revivedThisStage = false;
  game.doubledThisClear = false;
  player.hp = 100;
  player.maxHp = 100;
}

/* ==================== 1. rankedMode BİRİM TESTLERİ ==================== */

test('rankedMode: true → Kararlılık (resolve) hasar azaltımı 0, sayaç etkilenmez', () => {
  resetState();
  game.stage = 180;
  game.losses = 8;

  // Normal modda Kararlılık aktif olmalı
  assert.equal(game.rankedMode, false);
  const casualResolve = resolveNow();
  assert.equal(casualResolve, resolveCut(8, 180));
  assert.ok(casualResolve > 0);
  assert.equal(hurtMult(), 1 - casualResolve);
  assert.match(resolveText(), /Kararlılık/);

  // Sıralamalı modda Kararlılık tamamen 0
  game.rankedMode = true;
  assert.equal(resolveNow(), 0);
  assert.equal(hurtMult(), 1);
  assert.equal(resolveText(), '');

  noteLoss();
  assert.equal(game.losses, 8, 'rankedMode açıkken noteLoss sayacı artırmamalı');
  undoLoss();
  assert.equal(game.losses, 8, 'rankedMode açıkken undoLoss sayacı değiştirmemeli');
  noteWin();
  assert.equal(game.losses, 8, 'rankedMode açıkken noteWin sayacı değiştirmemeli');

  // Normal moda dönünce davranış birebir geri gelir
  game.rankedMode = false;
  assert.equal(resolveNow(), casualResolve);
  noteLoss();
  assert.equal(game.losses, 9);
});

test('rankedMode: true → reklam dirilmesi ve 2× bonus tamamen kapalı; false iken aynı', () => {
  resetState();
  bindUi({ showBattle() {}, hideBattle() {}, showLobby() {}, showStageClear() {}, showEnd() {}, showIntro() {} });

  // Normal modda reklam hakları açık
  assert.equal(adsLeft('revive'), AD_LIMITS.revive);
  assert.equal(adsLeft('double'), AD_LIMITS.double);
  assert.equal(useAd('double'), true);
  assert.equal(adsLeft('double'), AD_LIMITS.double - 1);

  // Sıralamalı modda reklam hakları 0 ve kullanılamaz
  game.rankedMode = true;
  assert.equal(adsLeft('revive'), 0);
  assert.equal(adsLeft('double'), 0);
  assert.equal(useAd('revive'), false);
  assert.equal(useAd('double'), false);

  // revive() çağrısı sıralamalı modda hiçbir etki yapmamalı
  game.mode = 'ended';
  player.hp = 0;
  game.revivedThisStage = false;
  revive();
  assert.equal(game.mode, 'ended');
  assert.equal(player.hp, 0);
  assert.equal(game.revivedThisStage, false);

  // doubleClearGold() çağrısı sıralamalı modda altın eklememeli
  game.mode = 'upgrade';
  game.lastClearBonus = 250;
  save.gold = 500;
  game.doubledThisClear = false;
  doubleClearGold();
  assert.equal(save.gold, 500);
  assert.equal(game.doubledThisClear, false);

  // Normal modda doubleClearGold() çalışır
  game.rankedMode = false;
  doubleClearGold();
  assert.equal(save.gold, 750);
  assert.equal(game.doubledThisClear, true);
});

test('rankedMode: true → koşu kartı 10 ile sınırlı, 11. kart reddedilir ve bölüm sonu softlock olmaz', () => {
  resetState();
  let lastStageShown = null;
  bindUi({
    showBattle() { lastStageShown = game.stage; },
    hideBattle() {}, showLobby() {}, showStageClear() {}, showEnd() {}, showIntro() {}
  });

  // Sıralamalı koşu başlat
  startStage(11, true, 1, null, { ranked: true });
  assert.equal(game.rankedMode, true);

  // 10 kart topla
  for (let i = 0; i < RANKED_CARD_CAP; i++) {
    const open = openRunCards();
    assert.ok(open.length > 0, `${i + 1}. kart seçilebilmeli`);
    assert.equal(applyRunCard(open[0]), true);
  }
  assert.equal(runCardCount(), 10);

  // 10 karttan sonra openRunCards() boş dönmeli ve 11. kart reddedilmeli
  assert.deepEqual(openRunCards(), []);
  assert.equal(applyRunCard({ id: 'dmg', level: 7, apply() { throw new Error('Uygulanmamalı'); } }), false);
  assert.equal(runCardCount(), 10);

  // Softlock kontrolü #1 (normal bölüm 11): yedek seçeneklerle (Ganimet Kesesi / Şifa Molası) 12. bölüme geçilir
  game.stage = 11;
  game.lastClearBonus = 200;
  const normalClear = clearChoices();
  assert.ok(normalClear.choices.length >= 2, '10 kart tavanında en az 2 yedek seçenek sunulmalı');
  assert.match(normalClear.choices[0].title, /Ganimet Kesesi/);
  assert.match(normalClear.choices[1].title, /Şifa Molası/);
  const goldBefore = save.gold;
  normalClear.choices[0].pick();
  assert.equal(game.stage, 12, 'Yedek seçenek seçilince sonraki bölüme geçmeli (softlock yok)');
  assert.equal(lastStageShown, 12);
  assert.equal(game.rankedMode, true, 'Çok bölümlü sıralamalı koşuda rankedMode korunmalı');
  assert.equal(runCardCount(), 10, 'Yedek seçenek kart sayısını artırmamalı');
  assert.ok(save.gold > goldBefore, 'Ganimet Kesesi altın eklemeli');
  assert.equal(readRun(), null, 'Sıralamalı koşu yerel tek oyunculu koşu kaydına yazmamalı');

  // Softlock kontrolü #2 (bölge finali / demirci molası: bölüm 40): yedek seçim + stop.go() 41'e geçer
  game.stage = 40;
  const stopClear = clearChoices();
  assert.ok(stopClear.stop, 'Bölüm 40 bölge finali stop nesnesi dönmeli');
  assert.equal(stopClear.stop.stage, 41);
  assert.ok(stopClear.choices.length >= 2);
  stopClear.choices[1].pick();
  stopClear.stop.go();
  assert.equal(game.stage, 41, 'Bölge finalinde yedek seçim sonrası sonraki bölüme geçmeli');
  assert.equal(runCardCount(), 10);
  assert.equal(readRun(), null);

  // Lobiye çıkınca rankedMode sıfırlanır
  leaveBattle();
  assert.equal(game.rankedMode, false);

  // Normal modda (rankedMode === false) 10 karttan fazla birikebilir
  game.runBuffs = freshRunBuffs();
  for (let i = 0; i < 12; i++) {
    const open = openRunCards();
    assert.ok(open.length > 0);
    assert.equal(applyRunCard(open[0]), true);
  }
  assert.equal(runCardCount(), 12, 'Normal modda 10 kart üstü birikim değişmemeli');
});

test('rankedMode: kenarda duran normal koşu silinmez ve güç damgası yenilenmez', () => {
  resetState();
  bindUi({ showBattle() {}, hideBattle() {}, showLobby() {}, showStageClear() {}, showEnd() {}, showIntro() {} });
  const card = openRunCards()[0];
  applyRunCard(card);
  assert.equal(saveRun({ stage: 7, buffs: game.runBuffs, wave: 1, hp: 1, shield: 0 }), true);
  assert.equal(readRun().stage, 7);

  startStage(11, true, 1, null, { ranked: true });
  assert.equal(readRun()?.stage, 7, 'sıralamalı koşu başlarken');
  startMirror(10, 0, null, { ranked: true });
  assert.equal(game.rankedMode, true);
  assert.equal(readRun()?.stage, 7, 'sıralamalı düello başlarken');

  /* Sıralamalı molada alınan güç, normal koşuya kaçak girmez: damga uyuşmaz, koşu geçersiz kalır. */
  save.forge.dmg++;
  restampRun();
  assert.equal(readRun(), null);
  save.forge.dmg--;

  /* Normal modda düello koşuyu eskisi gibi bitirir. */
  leaveBattle();
  assert.equal(readRun()?.stage, 7);
  startMirror(10, 0);
  assert.equal(game.rankedMode, false);
  assert.equal(readRun(), null);
  leaveBattle();
});

/* ==================== 2. get_server_day() MOCK TESTLERİ ==================== */

test('get_server_day() mock: RPC başarılıyken sunucu gününü kullanır ve görev/ödül tarihini ona göre yönetir', async () => {
  resetState();
  const seenDays = [];
  bindCloud({ onServerDay: () => seenDays.push(todayStr()) });
  const res1 = await syncServerDay(async name => {
    assert.equal(name, 'get_server_day');
    return { data: '2026-12-28', error: null };
  });

  assert.equal(res1.ok, true);
  assert.equal(res1.day, '2026-12-28');
  assert.equal(todayStr(), '2026-12-28');
  assert.deepEqual(seenDays, ['2026-12-28']);

  // Günlük ödül bugünkü sunucu günüyle alınınca tekrar alınamaz
  save.lastDailyDate = todayStr();
  save.questDate = todayStr();
  save.quests = { kills: 14, stages: 2, combo: 15 };
  save.adUse = { date: todayStr(), double: 2, revive: 1 };
  assert.equal(dailyClaimed(), true);

  // Sunucu günü bir sonraki güne geçince ödül açılır, günlük görev ve reklam hakları sıfırlanır
  const res2 = await syncServerDay(async () => ({ data: '2026-12-29', error: null }));
  assert.equal(res2.ok, true);
  assert.equal(todayStr(), '2026-12-29');
  assert.equal(dailyClaimed(), false);
  assert.equal(save.questDate, '2026-12-29');
  assert.deepEqual(save.quests, { kills: 0, stages: 0, combo: 0 });
  assert.deepEqual(save.adUse, { date: '2026-12-29', double: 0, revive: 0 });
  assert.deepEqual(seenDays, ['2026-12-28', '2026-12-29']);

  // İleri-tarih koruması: kayıt 2026-12-29 iken daha eski bir tarih gelirse ödül yenilenmez
  save.lastDailyDate = '2026-12-29';
  save.quests = { kills: 7, stages: 0, combo: 3 };
  await syncServerDay(async () => ({ data: '2026-12-27', error: null }));
  assert.equal(dailyClaimed(), true);
  assert.equal(save.questDate, '2026-12-29');
  assert.equal(save.quests.kills, 7);
  bindCloud({ onServerDay() {} });
});

test('get_server_day() mock: 002 canlıda yokken (PGRST202/404) veya ağ hatasında çökmeden yerel korumaya düşer', async () => {
  resetState();

  // 002_hardening.sql henüz canlıda değil (PostgREST PGRST202)
  const missing = await fetchServerDay(async () => ({
    data: null, status: 404,
    error: { code: 'PGRST202', message: 'Could not find the function public.get_server_day without parameters in the schema cache' }
  }));
  assert.equal(missing.ok, false);
  assert.equal(missing.day, null);
  assert.equal(missing.unsupported, true);

  const synced = await syncServerDay(async () => ({
    data: null,
    error: { code: '42883', message: 'function public.get_server_day() does not exist' }
  }));
  assert.equal(synced.ok, false);
  assert.equal(synced.unsupported, true);
  assert.equal(todayStr(), localTodayStr(), 'RPC yokken yerel tarihe düşmeli');

  // Yerel ileri-tarih koruması hâlâ çalışır
  save.lastDailyDate = '2099-01-01';
  save.questDate = '2099-01-01';
  save.quests = { kills: 9, stages: 1, combo: 4 };
  ensureDailyReset();
  assert.equal(dailyClaimed(), true);
  assert.equal(save.quests.kills, 9);

  // Ağ hatası fırlatsa bile çökmez, eskimiş sunucu günü de saklanmaz
  await syncServerDay(async () => ({ data: '2026-01-02', error: null }));
  assert.equal(todayStr(), '2026-01-02');
  const netFail = await syncServerDay(async () => { throw new TypeError('Failed to fetch'); });
  assert.equal(netFail.ok, false);
  assert.equal(netFail.unsupported, false);
  assert.equal(todayStr(), localTodayStr());

  // Geçersiz tarih formatı reddedilir
  const badFmt = await syncServerDay(async () => ({ data: '28/12/2026', error: null }));
  assert.equal(badFmt.ok, false);
  assert.equal(todayStr(), localTodayStr());
});

/* ==================== 3. display_name DOĞRULAMA (NFC) VE TÜRKÇE HATA EŞLEME ==================== */

test('display_name istemci doğrulaması: NFC Türkçe karakter uzunluğu, boşluk temizleme ve yasak karakterler', () => {
  // Geçerli adlar + baş/son ve ardışık boşluk temizleme
  assert.deepEqual(validateDisplayName('  Kılıç   Ustası  '), { ok: true, name: 'Kılıç Ustası' });
  assert.deepEqual(validateDisplayName('Ab'), { ok: true, name: 'Ab' });

  // macOS/iOS NFD ayrışmış Türkçe harfler (20 tane 'ş' = NFD'de 40 kod birimi, NFC'de 20 karakter)
  const nfd20 = 's\u0327'.repeat(20);
  assert.equal([...nfd20].length, 40);
  const nfcOk = validateDisplayName(nfd20);
  assert.equal(nfcOk.ok, true, 'NFD 20 Türkçe karakter NFC normalleştirmesiyle geçerli olmalı');
  assert.equal([...nfcOk.name].length, 20);

  // 21 karakter ret, 1 karakter ret, salt boşluk ret
  assert.equal(validateDisplayName('s\u0327'.repeat(21)).ok, false);
  assert.match(validateDisplayName('s\u0327'.repeat(21)).text, /2-20/);
  assert.equal(validateDisplayName('A').ok, false);
  assert.equal(validateDisplayName('     ').ok, false);

  // İstemci ile sunucu aynı karakterleri yasaklar (\u0000'ı PostgreSQL zaten saklayamaz)
  const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const jsSet = read('js/cloud.js').match(/FORBIDDEN_NAME_RE = \/(\[.+?\])\/u/)[1];
  const sqlSets = [...read('supabase/002_hardening.sql').matchAll(/'(\[\\u0001.+?\])'/g)].map(m => m[1]);
  assert.equal(sqlSets.length, 2);
  for (const set of sqlSets) {
    assert.equal(set.replace('\\u0001', '\\u0000').replace(/\\U000([0-9A-F]{5})/g, '\\u{$1}'), jsSet);
  }

  // Satır sonu, kontrol, sıfır genişlikli, BiDi ve egzotik boşluk karakterleri ret
  for (const bad of [
    'Ali\nVeli',
    'Ali\rVeli',
    'Ali\tVeli',
    'Ali\u0007',
    'Ali\u200BVeli',
    'Ali\u202EVeli',
    'Ali\u2066Veli',
    '\uFEFFAli',
    '\u00A0\u00A0\u00A0'
  ]) {
    const res = validateDisplayName(bad);
    assert.equal(res.ok, false, `Yasak karakter reddedilmeli: ${JSON.stringify(bad)}`);
    assert.match(res.text, /satır sonu|kontrol|görünmez/i);
  }
});

test('display_name ve bulut kaydı sunucu hataları Türkçe mesajlara doğru eşlenir', () => {
  // Görünen ad benzersizlik çakışması (23505)
  assert.equal(
    displayNameErrorText({ code: '23505', message: 'duplicate key value violates unique constraint "profiles_display_name_lower_uniq"' }),
    'Bu görünen ad zaten kullanılıyor. Başka bir ad seç.'
  );

  // Görünen ad uzunluk hatası (22023)
  assert.equal(
    displayNameErrorText({ code: '22023', message: 'display_name_length: Görünen ad 2-20 karakter olmalı' }),
    'Görünen ad 2-20 karakter olmalı.'
  );

  // Görünen ad yasak karakter hatası (22023)
  assert.equal(
    displayNameErrorText({ code: '22023', message: 'display_name_invalid_chars: Görünen ad satır sonu, kontrol veya görünmez karakter içeremez' }),
    'Görünen ad satır sonu, kontrol veya görünmez karakter içeremez.'
  );

  // Sunucunun `details` alanı oyuncunun yazdığı adı taşır: mesaj seçimini etkilemez
  assert.equal(
    displayNameErrorText({ code: '23514', message: 'new row violates check constraint "profiles_display_name_safe"', details: 'Failing row contains (uzun satır)' }),
    'Görünen ad 2-20 karakter olmalı ve geçersiz karakter içermemeli.'
  );

  // Tablo CHECK kısıtı (23514)
  assert.equal(
    displayNameErrorText({ code: '23514', message: 'new row for relation "profiles" violates check constraint "profiles_display_name_safe"' }),
    'Görünen ad 2-20 karakter olmalı ve geçersiz karakter içermemeli.'
  );

  // Yetki hatası (42501)
  assert.equal(
    displayNameErrorText({ code: '42501', message: 'permission denied for table profiles' }),
    'Bu alanı güncelleme yetkin yok.'
  );

  // Ağ hatası
  assert.equal(
    displayNameErrorText(new TypeError('Failed to fetch')),
    'Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.'
  );

  // Bulut kaydı >64 KB boyut hatası (23514 ve 413)
  assert.match(
    saveErrorText({ code: '23514', message: 'new row for relation "player_saves" violates check constraint "player_saves_size_check"' }),
    /64 KB/
  );
  assert.match(
    saveErrorText({ status: 413, message: '<html>nginx</html>' }),
    /64 KB/
  );

  // Bulut kaydı genel doğrulama hatası (22023 / 23514)
  assert.match(
    saveErrorText({ code: '22023', message: 'save_data_invalid: Kayıt verisi geçerli bir JSON nesnesi olmalı' }),
    /sunucu doğrulamasından geçemedi/i
  );

  // Bulut kaydı ağ hatası null döner (çevrimdışı yeniden deneme yolu işler)
  assert.equal(saveErrorText(new TypeError('Failed to fetch')), null);
});
