/* ============================================================================
 * admin.js — v2 Admin'in hesabı: kaydın kopyasında yolu, bayrakları, parayı ve bütün yükseltmeleri değiştirir; süren savaşa tek adımlık müdahaleler yapar.
 * Hiçbir şey yazmaz. Her kopya oyunun kendi onarımından (openSave) geçer: panelin verdiği kayıt, yenilenen sayfanın açacağı kayıttır.
 * ==========================================================================*/
import { isOver } from '../core/battle.js';
import { alive, kill, tell } from '../core/combat.js';
import { CHARMS, CHARM_SLOTS, activeCharms, charmLock, freshCharms, setCharm } from '../core/charms.js';
import { COSTUMES, FIRST, STEPS, freshCostumes } from '../core/costumes.js';
import { HABITS, freshDna } from '../core/dna.js';
import { freshDuel, tierCount } from '../core/duel.js';
import { EMBERS, EMBER_PARTS, TIERS, freshEmbers, setEmber } from '../core/embers.js';
import { MAX_LEVEL, PARTS, capOf, freshForge, setStamp, worthOf } from '../core/forge.js';
import { loverOf } from '../core/lover.js';
import { BRANCHES, BRANCH_MAX, GATES, MASTERY, freshMastery, pointsLeft, setRule } from '../core/mastery.js';
import { OPEN, isBoss, roomPlan } from '../core/road.js';
import { ELEMENTS, SLOTS, activeRunes, freshRunes, runeLock, setRune } from '../core/runes.js';
import { openSave } from '../core/save.js';
import { BETRAYAL, ENDINGS, LOVER_AT, MEMORIES, NAME, SCENES, THRONE, chooseHero, cleanName, isHero, nameClash } from '../core/story.js';
import { TICK } from '../core/tuning.js';
import { breakStone, endlessOpen, fallRun, isThreshold, openRun, sealStone } from '../core/endless.js';
import { HAZARDS, fireHazard } from '../core/hazards.js';
import { freshPower } from '../core/void.js';
import { RANK, ULTIS, freshUlti, setUlti, ultiLock } from '../core/ulti.js';
import { GOLD_CAP } from '../core/unlock.js';
import { RANKS, WAKES } from '../core/awaken.js';
import { live, txt } from './words.js';

const copy = x => JSON.parse(JSON.stringify(x)), settle = s => openSave(s).save, whole = (v, most) => Math.max(0, Math.min(most, Math.floor(Number(v)) || 0));
const edit = (save, change) => { const s = copy(save); change(s); return settle(s); };
export { GOLD_CAP };
/* Sicil, başarım ve reklam hakları gibi tek alanlık değişiklik. Aşaması gelmemiş başarım onarımda düşer. */
export const tweak = edit;

/* ==================== YEDEK ==================== */
/* read(), write(veri): deponun tek anahtarı (store.js → vault) • kasa: { elle: { an, veri }, oto: { an, veri }, elli }
 * elle: düğmeyle alınan yedek • oto: Admin'in ilk değişikliğinden hemen önceki kayıt • elli: Admin'in değiştirdiği kaydın başlangıcı; aynı kayıt değiştikçe otomatik yedek yenilenmez, yoksa asıl kaydın yerini denemeler alırdı */
export function createVault({ read, write, now }) {
  const box = { elle: null, oto: null, elli: null, ...read() }, put = () => write(box), slot = save => ({ an: now(), veri: copy(save) });
  return {
    /* Değişiklikten önce ve sonra birlikte sorulur: sıfırlanan veya içe aktarılan kayıt da aynı denemenin parçasıdır. */
    guard(before, after) { if (box.elli !== before.basladi) box.oto = slot(before); box.elli = after.basladi; return put(); },
    take(save) { box.elle = slot(save); return put(); },
    /* which: 'elle' | 'oto' • Dönen: o kayıt, yoksa null. Yedek yerinde kalır, yeniden dönülebilir. */
    open(which) { const kept = box[which]; if (!kept) return null; box.elli = null; put(); return settle(kept.veri); },
    /* { elle, oto }: alındıkları an ve neredeler */
    list: () => Object.fromEntries(['elle', 'oto'].map(k => [k, box[k] && { an: box[k].an, bolum: box[k].veri.enBolum, altin: box[k].veri.altin }]))
  };
}
export const exportText = save => JSON.stringify(save, null, 1);
/* Kaydın kendisi de zarfı ({ damga, veri }) da okunur. { save } veya { hata } */
export function readImport(text, now = 0) {
  let raw; try { raw = JSON.parse(text); } catch { return { hata: txt('motor.admin.readImport.hata') }; }
  const o = openSave(raw?.veri && raw.damga ? raw.veri : raw, now);
  return o.durum === 'yeni' ? { hata: txt('motor.admin.readImport.hata.2') } : o.durum === 'ileri' ? { hata: txt('motor.admin.readImport.hata.3') } : { save: o.save, onarildi: o.durum !== 'tamam' };
}

/* ==================== KAHRAMAN VE DNA ==================== */
const awake = s => { const h = s.hikaye; if (isHero(h.seciliKarakter)) return; h.oyuncuAdiKilitli = false; chooseHero(s, 'alaz'); h.sahne.acilis = true; };
/* Kilidi yalnızca burası aşar. Yazılmış ad yeni ortağın adıyla aynıysa düşer. */
export const swapHero = (save, id) => edit(save, s => { awake(s); s.hikaye.seciliKarakter = id; });
/* { save } veya { hata } • '' varsayılan ada döner */
export function rename(save, text) {
  const id = save.hikaye.seciliKarakter || 'alaz', name = cleanName(text);
  if (nameClash(id, text)) return { hata: txt('motor.admin.rename.hata') }; if (text.trim() && !name) return { hata: txt('motor.admin.rename.hata.2', { a: NAME.min }) };
  return { save: edit(save, s => { awake(s); s.hikaye.oyuncuAdi = name; }) };
}
/* value: 0–1. Hiç öğrenilmemiş kaydın alışkanlığı okunmaz: ayarlanan, bir bölümden öğrenilmiş sayılır. */
export const setHabit = (save, id, value) => edit(save, s => { const { dna } = s.hikaye; dna[id] = value; dna.ornek = Math.max(1, dna.ornek); });
export const clearHabits = save => edit(save, s => { s.hikaye.dna = freshDna(); });
export const HABIT_IDS = Object.freeze(Object.keys(HABITS));

/* ==================== YOL VE BAYRAKLAR ==================== */
export const SPOTS = Object.freeze([1, 50, 150, 300, 499, 500, 501, 550, 750, 950, 999, 1000]);
/* Her rakibin, tuzağın ve niteliğin ilk çıktığı bölüm. Bütün yol bir kez taranır (~40 ms), o da ilk ışınlanmada. */
let seenAt = null;
function debuts() {
  if (seenAt) return seenAt; seenAt = {};
  for (let n = 1; n <= OPEN; n++) { const p = roomPlan(n); for (const id of [...p.waves.flat(), ...p.traps.map(t => t.kind), ...(p.marks?.flat() || [])]) if (id) seenAt[id] ??= n; }
  return seenAt;
}
/* Yolu ve hikâyenin izini birlikte kurar: biri ötekini yalanlasaydı onarım yenilenen sayfada düzeltirdi. seen(sahne veya anı, bölümü): izlenmiş mi • son: Taht geçildiyse final */
function road(save, far, seen, son = null, more = () => {}) {
  return edit(save, s => {
    awake(s); const first = debuts(); s.tanidik = [...s.tanidik.filter(id => !first[id]), ...Object.keys(first).filter(id => first[id] <= far)]; /* 500'e ışınlanana ilk bölümün dersi verilmez */ const h = s.hikaye; s.enBolum = far; s.kosu = null; h.kopru = false; h.finalSecimi = far >= THRONE ? son : null;
    h.sahne = Object.fromEntries(Object.entries(SCENES).map(([id, { bolum }]) => [id, id === 'acilis' || !!seen(id, bolum)]));
    h.acilanAnilar = Object.keys(MEMORIES).filter(id => seen(id, MEMORIES[id].bolum)); more(s, h);
  });
}
const was = save => id => save.hikaye.sahne[id] || save.hikaye.acilanAnilar.includes(id);
/* n. odanın kapısı. ilk: yol n'den önce biter, n'nin sahneleri henüz izlenmemiştir • değilse oda geçilmiştir, yeniden oynanır; Taht'ta final de seçilmiş olmalıdır */
export function jump(save, n, { ilk = true } = {}) {
  const at = Math.max(1, whole(n, OPEN)), old = was(save), far = ilk ? at - 1 : Math.max(at, save.enBolum);
  return road(save, far, (id, b) => (ilk ? b < at : b <= far || old(id)), save.hikaye.finalSecimi || 'affet', (s, h) => {
    if (ilk && at <= BETRAYAL + 1) h.yalnizUlti = false; // Kırık Yemin'in ilk, sessiz ultisi yeniden yaşansın
    if (!ilk || at > 1 && !isBoss(at - 1)) s.kosu = { bolum: at, can: 1 };
  });
}
/* 500, 750 veya 1000 geçilmiş mi. Kapatınca yol o odanın kapısına döner: sahneleri ilk kezmiş gibi oynar. */
export function setGate(save, n, on) {
  const old = was(save), far = on ? Math.max(n, save.enBolum) : Math.min(n - 1, save.enBolum);
  return road(save, far, (id, b) => (on ? b <= n || old(id) : b < n && old(id)), save.hikaye.finalSecimi || (n === THRONE ? 'affet' : null));
}
/* id: null seçimi kaldırır; Taht geçilmiş kalırsa karar yeniden beklenir */
export const setEnding = (save, id) => { const old = was(save); return id ? road(save, THRONE, () => true, id) : road(save, save.enBolum, key => key !== 'final1000' && old(key)); };
/* Sığınağın hâli yoldan ve finalden doğar: istenen hâle götüren yol kurulur. */
export function setLobby(save, id) {
  if (id.startsWith('final_')) return setEnding(save, id.slice(6)); if (id === 'sicak') return setGate(save, BETRAYAL, false);
  const old = was(save); return road(save, Math.max(BETRAYAL, Math.min(THRONE - 1, save.enBolum)), (key, b) => b <= BETRAYAL + 1 || b < THRONE && old(key));
}
/* Görünen tavan: 1: 500 • 2: 1000 • 3: Sonsuz Çember. Tavanın kendisi yazılmaz, onu doğuran yol kurulur; sahneler izlenmiş sayılır ki tavan hemen görünsün. */
export function setCap(save, step) {
  if (step === 1) return setGate(save, BETRAYAL, false); if (step === 3) return setEnding(save, save.hikaye.finalSecimi || 'affet');
  return road(save, Math.max(BETRAYAL, Math.min(THRONE - 1, save.enBolum)), (id, b) => b <= BETRAYAL + 1 || b < THRONE && was(save)(id));
}

/* ==================== SONSUZ ÇEMBER ==================== */
/* Çember kapalıysa önce Taht geçilmiş sayılır. */
const circled = (save, change) => edit(endlessOpen(save) ? save : setCap(save, 3), s => change(s, s.sonsuz));
export const WAVES = Object.freeze([10, 30, 50, 100, 250]);
/* n. dalganın kapısı. guclu: güç, o dalgaya kadar bütün özünü harcamış bir koşununki kadardır */
export const toWave = (save, n, guclu = true) => circled(save, (s, x) => { const by = k => (guclu ? Math.ceil((n - 1) * k) : 0), run = x.kosu; if (x.tas && x.tas.dalga >= n) x.tas = null; x.kosu = { dalga: n - 1, guc: { ...freshPower(), celik: by(0.85), tempo: by(0.16), zirh: by(0.8), yanki: by(0.16), akis: by(0.12) }, oz: run?.oz || 0, kul: run?.kul || 0, can: 1 }; });
export const grant = (save, oz, kul) => circled(save, s => { const run = openRun(s); run.oz += oz; run.kul += kul; });
/* Mühür Taşı yalnızca eşikte çakılır: koşu son geçtiği eşiğe alınır, kural esnetilmez. Çakılamazsa null */
export function plantStone(save) { let done = false; const s = circled(save, (s, x) => { const run = openRun(s); if (!isThreshold(run.dalga)) run.dalga = Math.max(10, run.dalga - run.dalga % 10); done = sealStone(s); }); return done ? s : null; }
export const dropRun = save => circled(save, s => { openRun(s); fallRun(s); });
export const smashStone = save => circled(save, s => { breakStone(s); });
/* [kimlik, ad, çağ] */
export const HAZARD_LIST = live(() => Object.entries(HAZARDS).map(([id, h]) => [id, h.ad, h.cag]));

/* İki sahne yoldan bağımsız yeniden borç olabilir: sığınağa dönünce oynar. */
export const setSeen = (save, id, on) => edit(save, s => { s.hikaye.sahne[id] = on; if (id === 'ihanet500') s.hikaye.kopru = !on; });
/* Panelin gösterdiği bayraklar */
export function flagsOf(save) {
  const h = save.hikaye, late = h.kitap === 2;
  return { kitap: h.kitap, ihanetGecildi: h.ihanetGecildi, ihanetIzlendi: late && !h.kopru, lobiDonusumuGoruldu: h.lobiDonusumuGoruldu, ilkYuzlesmeGecildi: h.ilkYuzlesmeGecildi, finalSecimi: h.finalSecimi, lobiDurumu: h.lobiDurumu, gecildi: Object.fromEntries([BETRAYAL, ...LOVER_AT].map(n => [n, save.enBolum >= n])) };
}

/* ==================== PARA VE YÜKSELTMELER ==================== */
export const setPurse = (save, para, n) => edit(save, s => { s[para] = whole(n, GOLD_CAP); });
const own = (box, item, id, on) => { box.acik = box.acik.filter(x => x !== id); if (on && item.altin) box.acik.push(id); };
/* Bir kademenin kolu. get(kayıt): şimdiki kademe • set(kayıt, n): önündeki kilidi de açar • top: en yükseği. Yolun izin vermediğini onarım geri alır. */
const lever = (id, ad, top, get, set) => ({ id, ad, top, get, set });
const wake = (kol, id, unlock = () => {}) => (s, n) => { if (n) unlock(s); WAKES[kol].of(s)[id] = n; };
export const LEVERS = live(() => Object.freeze([
  { id: 'demirci', ad: txt('motor.admin.0.ad'), rows: Object.keys(PARTS).map(p => lever(`demirci-${p}`, PARTS[p].ad, MAX_LEVEL, s => s.demirci.seviye[p], (s, n) => { s.demirci.seviye[p] = n; s.demirci.odenen[p] = worthOf(n); })) },
  { id: 'kirilim', ad: txt('motor.admin.1.ad'), rows: EMBER_PARTS.map(p => lever(`kirilim-${p}`, PARTS[p].ad, TIERS, s => s.kirilim.kademe[p], (s, n) => { s.kirilim.kademe[p] = n; if (n) s.kirilim.secim[p] ||= EMBERS[p][0].id; })) },
  { id: 'ustalik', ad: txt('motor.admin.2.ad'), rows: BRANCHES.map(b => lever(`ustalik-${b}`, MASTERY[b].ad, BRANCH_MAX, s => s.ustalik.puan[b], (s, n) => { s.ustalik.puan[b] = Math.min(n, s.ustalik.puan[b] + pointsLeft(s)); fillRules(s); })) },
  { id: 'kostum', ad: txt('motor.admin.3.ad'), rows: Object.keys(COSTUMES).map(id => lever(`kostum-${id}`, COSTUMES[id].ad, STEPS.max, s => s.kostum.seviye[id], (s, n) => { s.kostum.seviye[id] = n; })) },
  { id: 'uyanis', ad: WAKES.kostum.ad, rows: Object.keys(COSTUMES).map(id => lever(`uyanis-${id}`, COSTUMES[id].ad, RANKS, s => s.kostum.uyanis[id], wake('kostum', id, s => { s.kostum.seviye[id] ||= 1; }))) },
  { id: 'run', ad: txt('motor.admin.5.ad'), rows: Object.keys(ELEMENTS).map(id => lever(`run-${id}`, ELEMENTS[id].ad, 1, s => +!runeLock(s, id), (s, n) => own(s.runler, ELEMENTS[id], id, n))) },
  { id: 'asim', ad: WAKES.run.ad, rows: Object.keys(ELEMENTS).map(id => lever(`asim-${id}`, ELEMENTS[id].ad, RANKS, s => s.runler.asim[id], wake('run', id, s => own(s.runler, ELEMENTS[id], id, 1)))) },
  { id: 'tilsim', ad: txt('motor.admin.7.ad'), rows: Object.keys(CHARMS).map(id => lever(`tilsim-${id}`, CHARMS[id].ad, 1, s => +!charmLock(s, id), (s, n) => own(s.tilsim, CHARMS[id], id, n))) },
  { id: 'ulti', ad: txt('motor.admin.8.ad'), rows: Object.keys(ULTIS).flatMap(id => [lever(`ulti-${id}`, ULTIS[id].ad, 1, s => +!ultiLock(s, id), (s, n) => own(s.ulti, ULTIS[id], id, n)), ...[['altin', txt('motor.admin.1.0.1')], ['kirik', txt('motor.admin.1.1.1')]].map(([k, ad]) => lever(`ulti-${id}-${k}`, `${ULTIS[id].ad}: ${ad}`, RANK[k].max, s => s.ulti[k][id], (s, n) => { if (n) own(s.ulti, ULTIS[id], id, 1); s.ulti[k][id] = n; }))]) },
  { id: 'yemin', ad: txt('motor.admin.9.ad'), rows: Object.keys(ULTIS).map(id => lever(`yemin-${id}`, ULTIS[id].ad, RANKS, s => s.ulti.yemin[id], wake('yemin', id, s => own(s.ulti, ULTIS[id], id, 1)))) },
  { id: 'ayna', ad: txt('motor.admin.10.ad'), rows: [lever('ayna', txt('motor.admin.10.rows.0'), tierCount(), s => s.ayna.gecti, (s, n) => { s.ayna.gecti = n; })] }
]));
const leverOf = id => LEVERS.flatMap(g => g.rows).find(x => x.id === id);
export const pull = (save, id, n) => { const x = leverOf(id); return edit(save, s => x.set(s, whole(n, x.top))); };
/* Yolun şimdi izin verdiği en yükseği: deneyip onarımdan geçen kopyadan okunur, kural ikinci kez yazılmaz. */
export function ceiling(save, id) { const x = leverOf(id); for (let n = x.top; n > x.get(save); n--) { const s = pull(save, id, n); if (x.get(s) === n) return n; } return x.get(save); }
/* En alçağı: yolun kendiliğinden verdiği güç ve ilk kostüm geri alınamaz. */
export const bottom = (save, id) => leverOf(id).get(pull(save, id, 0));
const fillRules = s => { for (const b of BRANCHES) GATES.forEach((_, i) => { if (!s.ustalik.secim[b][i]) setRule(s, b, i, MASTERY[b].kat[i][0].id); }); };
/* Boş yuvalar, damgalar ve seçimler dolar; oyuncunun kendi seçimi değişmez. */
function equip(save) {
  return edit(save, s => {
    SLOTS.forEach((_, i) => { if (!activeRunes(s)[i]) for (const id of Object.keys(ELEMENTS)) if (!s.runler.yuva.includes(id) && setRune(s, i, id)) break; });
    CHARM_SLOTS.forEach((_, i) => { if (!activeCharms(s)[i]) for (const id of Object.keys(CHARMS)) if (!s.tilsim.yuva.includes(id) && setCharm(s, i, id)) break; });
    if (!s.ulti.secili) Object.keys(ULTIS).some(id => setUlti(s, id)); fillRules(s);
    for (const p of Object.keys(PARTS)) if (!s.demirci.damga[p]) setStamp(s, p, PARTS[p].damga[0].id);
    for (const p of EMBER_PARTS) if (!s.kirilim.secim[p]) setEmber(s, p, EMBERS[p][0].id);
  });
}
/* Her kol, bulunduğun bölümün izin verdiği yere çekilir. Demirci'nin tavanı da yoldan gelir. */
export function maxAll(save) {
  let s = save; for (const x of LEVERS.flatMap(g => g.rows)) { const top = x.id.startsWith('demirci-') ? capOf(s.enBolum) : ceiling(s, x.id); if (top > x.get(s)) s = pull(s, x.id, top); }
  return equip(s);
}
/* Bütün güç gider; yol, para ve hikâye kalır. */
export const strip = save => edit(save, s => { Object.assign(s, { demirci: freshForge(), ustalik: freshMastery(), runler: freshRunes(), tilsim: freshCharms(), ulti: freshUlti(), ayna: freshDuel(), kostum: freshCostumes(), kirilim: freshEmbers() }); s.kostum.secili = FIRST; });
export const PROFILES = live(() => Object.freeze({ kitap1: Object.freeze({ ad: txt('motor.admin.kitap1.ad'), bolum: 499 }), kitap2: Object.freeze({ ad: txt('motor.admin.kitap2.ad'), bolum: 999 }) }));
export function profile(save, id) { const s = jump(strip(save), PROFILES[id].bolum); s.altin = s.kirik = GOLD_CAP; return maxAll(s); }

/* Yol geri gidince kırpılan takım, yol yeniden ilerleyince geri gelir: 750'yi deneyip 1'e, oradan 999'a atlayan her şeyini yitirmesin.
 * Arada takım başka yoldan değiştiyse eskisi unutulur. Dönen işlev (kayıt, değişiklik) alır, yeni kaydı verir. */
export function createShelf() {
  const POWERS = ['demirci', 'ustalik', 'runler', 'tilsim', 'ulti', 'ayna', 'kostum', 'vitrin', 'kirilim'], power = s => Object.fromEntries(POWERS.map(k => [k, s[k]]));
  let kept = null;
  return (save, change) => {
    const mine = kept && JSON.stringify(power(save)) === kept.now ? { ...save, ...copy(kept.full) } : save, next = change(mine);
    kept = { now: JSON.stringify(power(next)), full: copy(power(mine)) }; return next;
  };
}

/* ==================== SAVAŞ İÇİ ==================== */
/* Motorun kuralları değişmez: her adımın iki yanında dünyaya dokunulur (fight.js → probe).
 * set: { olumsuz, tek: açık mı • kazan: kazanılacak oda { w, room } • kaybet: sıradaki adımda düş • tehlike: rakipler gelince doğacak arena tehlikesi } */
export const freshMeddling = () => ({ olumsuz: false, tek: false, kazan: null, kaybet: false, tehlike: '', odunc: false });
const LENT = TICK * 4; // kısa dokunulmazlık: adımı örter, ekranda yanıp sönmeye fırsat bulmadan geri alınır
/* Eşiği olan boss ölmez, eşiğine iner: 750'de kaçar, 1000'de yüz değiştirir. */
function smite(w, e) { if (e.iron > 0 || e.state === 'dead') return; if (e.floor > 0) e.hp = e.floor; else kill(w, e, 'boss'); }
export function before(w, set) {
  const h = w.hero, going = w.phase === 'intro' || w.phase === 'fight';
  if (set.kaybet && (going || isOver(w))) { set.kaybet = false; if (going && h.hp > 0) { h.hp = 0; tell(w, 'yenilgi', h.x, h.y); } return; } // iki oda arasında istenen yenilgi sıradaki odayı bekler
  if (set.olumsuz && !isOver(w) && h.safe <= TICK) { h.safe = LENT; set.odunc = true; }
  if (set.tehlike && w.phase === 'fight') { fireHazard(w, set.tehlike); set.tehlike = ''; }
  if (!set.kazan) return; if (set.kazan.w !== w || set.kazan.room !== w.room || !going) { set.kazan = null; return; }
  if (w.phase === 'fight') { w.wave = w.rooms[w.room].length; for (const e of w.enemies) smite(w, e); } // gelmemiş dalgalar da geçilmiş sayılır
}
const FOREIGN = new Set(['ok', 'rakip', 'tuzak']); // oyuncunun vuruşu olmayanlar
export function after(w, set) {
  if (set.odunc) { set.odunc = false; if (w.hero.safe <= LENT) w.hero.safe = 0; }
  if (set.tek) for (const x of [...w.events]) if ((x.type === 'isabet' || x.type === 'blok') && x.foe && !FOREIGN.has(x.kind) && alive(x.foe)) smite(w, x.foe);
}
export const bossIn = w => w.enemies.find(e => (e.cfg.boss || e.cfg.sevgili || e.cfg.duel) && e.state !== 'dead') || null;
/* Canı share payına getirir; eşiğin altına inmez. Dönen: gerçek pay, boss yoksa −1 */
export function setBossLife(w, share) { const e = bossIn(w); if (!e) return -1; e.hp = Math.max(e.floor || 0, 1, e.hpMax * share); e.shown = 1; return e.hp / e.hpMax; }
export function fillUlti(w) { const h = w.hero; if (!h.kit.ulti) return false; h.ult = 1; tell(w, 'ulti_hazir', h.x, h.y); return true; }
/* Dolan pasifin adı; kahramansız kitte '' */
export function chargePassive(w) { const h = w.hero, { pasif } = h.kit; if (!pasif) return ''; h.yuk = pasif.yuk; tell(w, 'pasif', h.x, h.y, pasif.yuk > 1 ? { id: 'yuk', n: h.yuk } : { id: 'isindi' }); return pasif.ad; }
export const healUp = w => { w.hero.hp = w.hero.hpMax; };
/* Karşıdaki Sevgili yeni alışkanlığa hemen uyarlanır; hamleleri, hasarı ve uyarıları aynı kalır. */
export function retrain(w, dna) {
  const e = w.enemies.find(x => x.cfg.sevgili && x.state !== 'dead'); w.plan.dna = dna; if (!e) return false;
  const { aliskanlik, tart } = loverOf(w.plan.rooms[w.room].chief, w.hero.kit.kahraman, dna); e.cfg = { ...e.cfg, aliskanlik, tart }; return true;
}
export const ENDING_IDS = Object.freeze(Object.keys(ENDINGS));
