/* ============================================================================
 * atlas-book.js — Hikâyenin tamamı, okuma sırasıyla. Oyunda dağınık duran bütün sözleri (açılış, sığınak, boss, sahne, anı, final, fısıltı, yemin)
 * bölüm bölüm dizer; Admin'in Hikâye sekmesi okur. Metin uydurmaz ve hiçbir şeyi kısmaz: pakete eklenen söz burada da görünür (tests/v2.gorsel.test.mjs).
 * ==========================================================================*/
import { BANTER, BOSS_LINES, SCENARIOS, SHARD_TEXTS, UI } from '../data/story/paket.js';
import { ANILAR } from '../data/story/anilar.js';
import { CAGLAR } from '../data/story/caglar.js';
import { IPUCLARI } from '../data/story/ipuclari.js';
import { LOBI } from '../data/story/lobi.js';
import { ENDINGS, EPOCHS, HEROES, MEMORIES, SHARDS, namesOf } from './core/story.js';
import { testSave } from './core/testbed.js';
import { CHOICE, LOOPS, PROLOGUE, RESET, fill, heroCards, scriptOf, sealCards, voiced } from './lines.js';

const say = text => ({ kim: 'anlatici', ad: '', text }), CUE = { bosta: 'Boşta', demirci: 'Demirci\'de', kostum: 'Kostüm değişince', yenilgi: 'Yenilgiden sonra', ayna: 'Ayna\'dan sonra', donus: 'Dönüşte', ocak: 'Ocağın başında', son_esik_450_499: 'Son eşik, 450–499' };
const mine = (s, x) => !x.icin || x.icin === s.hikaye.seciliKarakter, SIDE = { alaz: 'player_alaz_partner_sera', sera: 'player_sera_partner_alaz' };
/* Bir söz kümesi. items: paketin sözleri { lines } */
const talks = (s, ad, items, alt = 'Sığınak') => ({ ad, alt, satir: items.flatMap((x, i) => [...(i ? [null] : []), ...voiced(s, x.lines)]) }); // null: iki ayrı konuşmanın arası
/* Önceki dilimin havuzu, ana göre kümelenmiş */
function olds(s, evre) {
  const group = {}; for (const x of LOBI) if (x.evre === evre && mine(s, x)) (group[x.an] ||= []).push({ lines: x.satir.map(([speaker, text]) => ({ speaker, text })) });
  return Object.entries(group).map(([an, list]) => talks(s, CUE[an] || an, list, 'Sığınak, ilk yazılan sözler'));
}

/* Yolun bir parçası: çağ kapıları, bosslar, anılar ve kırıklar bölüm sırasıyla */
function road(s, from, to) {
  const list = [], put = (n, sira, part) => { if (n >= from && n <= to) list.push([n, sira, part]); };
  for (const e of EPOCHS) put(e.ilk, 0, { ad: `${e.no}. çağ: ${e.ad}`, alt: `Bölüm ${e.ilk}–${e.son}`, satir: (CAGLAR.find(c => c.cag === e.no)?.satir || []).map(say), kapi: true });
  for (const b of BOSS_LINES.bosses) if (b.mode === 'banner') put(b.stage, 1, { ad: fill(b.name, s), alt: `Bölüm ${b.stage} • Boss`, satir: [b.entry, b.defeat].map((t, i) => ({ kim: 'boss', ad: i ? 'Yenilince' : 'Karşına çıkınca', text: fill(t, s) })) });
  put(750, 1, scene(s, 'yuzlesme750', 'Odaya girince')); put(750, 1, scene(s, 'kacis750', 'Canı %30\'a inince')); // 500 ve 1000 kendi bölümlerindedir
  for (const x of ANILAR) if (mine(s, x)) put(MEMORIES[x.ani].bolum, 2, { ad: MEMORIES[x.ani].dongu ? `Geri dönen anı: ${MEMORIES[x.ani].dongu}. döngü` : 'Geri dönen anı: el yazısı', alt: `Bölüm ${MEMORIES[x.ani].bolum} geçilince`, satir: x.satir.map(t => say(fill(t, s))) });
  for (const x of SHARD_TEXTS.shards) put(SHARDS[x.loopNumber], 3, { ad: x.title, alt: `Bölüm ${SHARDS[x.loopNumber]} • Anı kırığı`, satir: [say(fill(x.excerpt, s))] });
  return list.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
const scene = (s, id, alt) => { const x = scriptOf(s, id); return { ad: x.title, alt, satir: x.beats.flatMap(b => [...(b.title ? [{ kim: 'baslik', ad: '', text: b.title }] : []), ...(b.label ? [{ kim: 'baslik', ad: '', text: b.label }] : []), ...(b.text ? [{ kim: b.kim || 'anlatici', ad: b.ad, text: b.text }] : [])]) }; };
const hall = id => ({ ad: UI.lobbyStates[id].label, alt: 'Sığınağın hâli', satir: [say(UI.lobbyStates[id].atmosphere)] });

/* Bütün hikâye, seçilen kahramanın ağzından. Dönen: [{ id, ad, alt, parca: [{ ad, alt, satir: [{ kim, ad, text } | null], kapi }] }] */
export function bookOf(save, hero = save.hikaye.seciliKarakter || 'alaz') {
  const s = testSave(save, { bolum: 1000, kahraman: hero }), n = namesOf(s), { phases, characterSpecific_1_499: sides, postEndingLobbyLines: after } = BANTER, { warning, cards } = sealCards(), [gate, throne] = [500, 1000].map(n => BOSS_LINES.bosses.find(b => b.stage === n));
  const stage = (id, ad, key, evre) => { const p = phases[key], [from, to] = p.stageRange; return { id, ad, alt: `Bölüm ${from}–${to}`, parca: [...road(s, from, to === 500 ? 499 : to), ...Object.entries(p.triggers).map(([an, list]) => talks(s, CUE[an] || an, list)), ...olds(s, evre)] }; };
  const cold = (id, ad, key, more = []) => { const p = phases.evre_4_bos_siginak.subPhases[key], [from, to] = p.stageRange; return { id, ad, alt: `Bölüm ${from}–${to}`, parca: [...road(s, from, to), talks(s, 'Boş sığınakta', p.entries), ...more] }; };
  const first = stage('evre1', 'Yemin', 'evre_1_sicak', 1);
  first.parca.push(talks(s, `${n.sen} ile ${n.sevgili}`, sides[SIDE[s.hikaye.seciliKarakter]], 'Sığınak, bölüm 1–499'));
  return [
    { id: 'acilis', ad: 'Açılış', alt: 'İlk savaştan önce', parca: [{ ad: 'Önsöz', alt: '', satir: PROLOGUE.map(say) }, { ad: CHOICE.title, alt: 'Karakter seçimi', satir: [say(CHOICE.note), ...heroCards().map(h => ({ kim: h.id === hero ? 'oyuncu' : 'ortak', ad: `${h.ad}, ${h.stil}`, text: h.soz }))] }, hall('sicak')] },
    first, stage('evre2', 'Sürçmeler', 'evre_2_surcme', 2), stage('evre3', 'Veda', 'evre_3_veda', 3),
    { id: 'ihanet', ad: 'Kırık Yemin', alt: 'Bölüm 500 ve 501', parca: [{ ad: gate.name, alt: 'Bölüm 500 • Boss', satir: [{ kim: 'boss', ad: 'Karşına çıkınca', text: fill(gate.entry, s) }] }, scene(s, 'ihanet500', '500 geçilince'), scene(s, 'lobi501', 'Sığınağa dönünce'), hall('bos')] },
    cold('ofke', 'Öfke', 'ofke_501_600', [{ ad: 'Yenilince', alt: 'Bölüm 501 ve sonrası', satir: UI.defeatWakeup_501Plus.map(say) }, ...olds(s, 4)]), cold('hafiza', 'Hafıza', 'hafiza_601_800'),
    cold('karar', 'Karar', 'karar_801_1000'),
    { id: 'taht', ad: 'Taht', alt: 'Bölüm 1000', parca: [scene(s, 'giris1000', 'Odaya girince'), scene(s, 'faz1000', 'Canı %50\'ye inince'), scene(s, 'final1000', 'Yenilince'), { ad: fill(throne.name, s), alt: 'Bölüm 1000 • Boss', satir: [{ kim: 'boss', ad: 'Son sözü', text: fill(throne.defeat, s) }] }, { ad: 'Dört kart', alt: 'Son karar', satir: [say(warning), ...cards.map(c => ({ kim: 'baslik', ad: `${c.ad} • ${c.yol}`, text: c.soz }))] }] },
    ...cards.map(c => { const e = SCENARIOS.scenes.scene_1000_choice.endings[c.id]; return { id: `son-${c.id}`, ad: c.yol, alt: `Final: ${ENDINGS[c.id].ad}`, parca: [scene(s, `son-${c.id}`, 'Kapanış'), hall(e.lobbyState), talks(s, 'Sığınakta', after[e.lobbyState], 'Finalden sonra'), { ad: e.shelfReward.name, alt: 'Son Mühür ödülü', satir: [say(e.shelfReward.lore)] }] }; }),
    { id: 'fisilti', ad: 'Fısıltılar', alt: 'On iki sistemin üç yüzü', parca: [...Object.entries(UI.twelveSystemsDualWhispers.systems).map(([id, w]) => ({ ad: SYSTEM[id] || id, alt: '', satir: [['300\'den önce', w.before300], ['300–500', w.stage300_500], ['501\'den sonra', w.after501]].map(([ad, text]) => ({ kim: 'boss', ad, text: fill(text, s) })) })), { ad: 'On iki ipucu', alt: 'İlk yazılan notlar', satir: IPUCLARI.flatMap(x => [{ kim: 'boss', ad: x.ad, text: x.ipucu }, ...x.satir.map(say)]) }] },
    { id: 'yemin', ad: 'Yeminler', alt: 'Ultinin üç giysisi', parca: UI.oathUltiOverlays.slots.map((o, i) => ({ ad: `${i + 1}. yemin`, alt: '', satir: ['ikiliYemin', 'kirikYemin', 'onarilmisYemin'].map(k => ({ kim: 'boss', ad: o[k].name, text: fill(o[k].flavor, s) })) })) },
    { id: 'pencere', ad: 'Pencereler', alt: 'Hikâyenin ekran metinleri', parca: [{ ad: LOOPS.title, alt: '', satir: [LOOPS.subtitle, LOOPS.tabs.memories.emptyText, LOOPS.tabs.replays.emptyText].map(say) }, { ad: UI.sonMuhurShelf.title, alt: '', satir: [UI.sonMuhurShelf.unlockedBadge, UI.sonMuhurShelf.lockedBadge, UI.sonMuhurShelf.lockedDescription].map(say) }, { ad: 'Ad seçimi', alt: '', satir: [CHOICE.name.label, CHOICE.name.lockWarning, CHOICE.name.collisionError.replaceAll('{ORTAK}', HEROES[HEROES[hero].es].ad)].map(say) }, { ad: RESET.settingsButton, alt: '', satir: [RESET.step1Title, RESET.step1Body, RESET.step2Title, RESET.step2Body].map(say) }] }
  ];
}
const SYSTEM = { demirci: 'Demirci', kostum: 'Kostümler', run: 'Rünler', tilsim: 'Tılsımlar', ulti: 'Ulti', ayna: 'Ayna Düellosu', gunluk_gorev: 'Günlük görevler', ustalik: 'Ustalık', altin_ekonomi: 'Altın', kirik_kaynak: 'Kırık', perde_yol: 'Yol', siginak_yenilgi: 'Yenilgi' };
