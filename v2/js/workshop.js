/* ============================================================================
 * workshop.js — Demirci (501'den sonra Yasak Ocak) ve Ustalık: güçlenmenin iki sayfası. Kuralların sayılarını ekran metnine çevirir, seçimi kayda işler.
 * ==========================================================================*/
import { CORE, DEEP, MAX_LEVEL, PARTS, STAMP_AT, WEIGHTS, blocked, capOf, opensAt, priceOf, shardPrice, shardsIn, setStamp, setWeight, spentOn, takeApart, upgrade } from './core/forge.js';
import { COST, EMBERS, EMBER_PARTS, TIERS, emberBlocked, emberOpen, forgeEmber, forgeName, setEmber, shardsLeft } from './core/embers.js';
import { BRANCHES, BRANCH_MAX, GATES, MASTERY, POINTS, gateOpen, givePoint, pointAct, pointsLeft, pointsOf, setRule, spentPoints, takeBack, unchosen } from './core/mastery.js';
import { gearOf, plainOf } from './core/gear.js';
import { ask, murmur, toast } from './shell/ui.js';
import { whisperOf } from './lines.js';
import { showForge } from './shell/forge-screen.js';
import { showMastery } from './shell/mastery-screen.js';
import { runDemo } from './practice.js';
import { runTab, vowOf } from './refuge.js';
import { locale, percent, txt } from './core/i18n.js';

const tr = n => n.toLocaleString(locale()), secs = n => n.toLocaleString(locale(), { maximumFractionDigits: 2 });
/* Kısa etkilerdeki 'güç' sözünün karşılığı; dört sayfanın ? düğmesi aynı sözü söyler. */
export const POWER = () => txt('workshop.forgeRules.guc.2');
const RULE = Object.fromEntries(BRANCHES.flatMap(b => MASTERY[b].kat.flat().map(r => [r.id, { ...r, branch: b }])));

/* visit(ad, yenile, durdur): sayfayı lobiye tanıtır • mark(an): sığınağa dönünce ortak bundan söz eder • onward(kayıt): savaşa dönüş düğmesi { text, run } • onBack(): menü • ads: ödüllü düğmeler (ads-room.js) */
const STANCE = { vur: 'savur', atil: 'gard', don: 'guc' }; // seçili hamlenin duruşu
export function createWorkshop({ getSave, mark = () => {}, persist, audio, quality, visit, onward, onBack, ads = null }) {
  /* ==================== DEMİRCİ ==================== */
  const cracks = s => (emberOpen(s) ? EMBER_PARTS.filter(p => !emberBlocked(s, p)).length : 0), idle = s => EMBER_PARTS.some(p => s.kirilim.kademe[p] && !s.kirilim.secim[p]);
  const undone = (s, p) => (s.demirci.seviye[p] >= STAMP_AT && !s.demirci.damga[p]) || (s.kirilim.kademe[p] > 0 && !s.kirilim.secim[p]); // seçim bedava, unutulan boşa gider
  const ready = s => Object.keys(PARTS).filter(p => !blocked(s, p)).length + cracks(s);
  function openForge() {
    const screen = showForge({ title: forgeName(getSave()), onBack }), tab = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'demirci' }), onHit: () => audio.play('dovme') }); // çınlama çekicin değdiği ana aittir
    const s0 = getSave(), ids = Object.keys(PARTS); let open = ids.find(p => undone(s0, p)) || ids.find(p => !blocked(s0, p)) || ids[0];
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'demirci'));

    function show() {
      const s = getSave(), d = s.demirci, kit = gearOf(s), cap = capOf(s.enBolum), back = spentOn(d), melt = shardsIn(d);
      const change = (ok, sound) => { if (!ok) return; persist(); if (sound === 'dovme') tab.act('dov'); else audio.play(sound); show(); };
      const fire = emberOpen(s), lead = !blocked(s, open) ? 'dov' : fire && !emberBlocked(s, open) ? 'kir' : 'savas';
      screen.show({
        lead, rules: () => forgeRules(getSave(), open), voice: () => whisperOf(getSave(), 'demirci'), gold: s.altin, embers: fire ? shardsLeft(s) : null, shards: s.kirik, fight: onward(s), spark: ads && { ad: txt('workshop.show.spark.ad'), ne: txt('workshop.show.spark.ne'), offer: ads.spark(show) },
        stats: [[txt('workshop.stats.0.0'), tr(kit.hp)], [txt('workshop.stats.1.0'), kit.swing.map(c => Math.round(c.dmg)).join(' / ')], [txt('workshop.stats.2.0'), percent(Math.round(kit.crit * 100))], [txt('workshop.stats.3.0'), txt('workshop.stats.3.1', { a: secs(kit.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0)) })]],
        weights: Object.entries(WEIGHTS).map(([id, w]) => ({ id, ad: w.ad, ne: w.ne, on: d.agirlik === id, run: () => change(setWeight(s, id), 'blok') })),
        refund: back ? { text: txt('workshop.show.refund.text', { a: tr(back), b: melt ? txt('workshop.show.refund.text.2', { melt }) : '' }), run: refund } : null,
        parts: Object.entries(PARTS).map(([id, p]) => {
          const level = d.seviye[id], stop = blocked(s, id), shut = stop === 'son' || stop === 'kilit', price = shut ? 0 : priceOf(level), shards = shut ? 0 : shardPrice(level);
          const from = cap > DEEP && level >= DEEP ? DEEP : level < CORE || cap <= CORE ? 0 : CORE; // şerit yalnızca içinde olduğun dönemi çizer
          return {
            id, ico: id, ad: p.ad, on: id === open, wait: undone(s, id), look() { if (id !== open) { open = id; show(); } }, olcu: p.olcu, level, max: { 0: CORE, [CORE]: DEEP, [DEEP]: MAX_LEVEL }[from], from, cap, now: p.etki(level), next: level < MAX_LEVEL ? p.etki(level + 1) : '', price, shards, blocked: stop,
            why: stop === 'son' ? txt('workshop.show.parts.why') : stop === 'kilit' ? txt('workshop.show.parts.why.2', { a: opensAt(level + 1) }) : stop === 'altin' ? txt('workshop.show.parts.why.3', { a: tr(price - s.altin) }) : stop === 'kirik' ? txt('workshop.show.parts.why.4', { a: shards - s.kirik }) : '',
            run() { const ok = upgrade(s, id); if (ok) mark('demirci'); change(ok, 'dovme'); },
            stamps: { open: level >= STAMP_AT, text: txt('workshop.parts.stamps.text', { STAMP_AT, b: p.damga.map(x => x.ad).join(txt('workshop.parts.stamps.veya')) }), list: p.damga.map(x => ({ id: x.id, ad: x.ad, ne: x.ne, on: d.damga[id] === x.id, run: () => change(setStamp(s, id, x.id), 'kritik') })) },
            ember: fire ? fracture(s, id, change) : null
          };
        })
      });
    }
    /* Kademe geri alınmaz: bedeli düğmenin üstünde durur. Kırılmamış parçada iki seçenek ilk kademesiyle okunur. */
    function fracture(s, id, change) {
      const tier = s.kirilim.kademe[id], stop = emberBlocked(s, id), short = { oz: txt('workshop.fracture.short.oz'), altin: txt('workshop.fracture.short.altin', { a: tr(COST.altin[tier] - s.altin) }), kirik: txt('workshop.fracture.short.kirik', { a: COST.kirik[tier] - s.kirik }) };
      return {
        tier, max: TIERS, blocked: stop, cost: stop === 'son' ? null : { oz: COST.oz[tier], altin: COST.altin[tier], kirik: COST.kirik[tier] }, why: short[stop] || '', next: tier && stop !== 'son' && s.kirilim.secim[id] ? txt('workshop.fracture.next', { a: EMBERS[id].find(r => r.id === s.kirilim.secim[id]).ne(tier) }) : '', run: () => change(forgeEmber(s, id), 'dovme'),
        list: EMBERS[id].map(r => ({ id: r.id, ad: r.ad, ne: r.ne(Math.max(0, tier - 1)), on: tier > 0 && s.kirilim.secim[id] === r.id, off: !tier, run: () => change(setEmber(s, id, r.id), 'kritik') }))
      };
    }
    /* Açık parçanın kuralları önde, ocağın kuralları arkada */
    function forgeRules(s, id) {
      const p = PARTS[id], fire = emberOpen(s), k = Math.max(0, s.kirilim.kademe[id] - 1);
      return [[p.ad], p.ne, ...p.damga.map(x => [x.ad, x.tam]), ...(fire ? EMBERS[id].map(r => [r.ad, r.tam(k)]) : []),
        [txt('workshop.forgeRules.genel')], `${txt('workshop.forgeRules.dov')}${fire ? txt('workshop.forgeRules.dov.2') : ''}`, [txt('forgeScreen.part.stamps'), txt('workshop.forgeRules.damga', { STAMP_AT })], fire && [txt('forgeScreen.fracture.textContent.2'), txt('workshop.forgeRules.kirilim')], fire && [txt('workshop.forgeRules.guc'), POWER()],
        [txt('forgeScreen.showForge.show.textContent')], txt('workshop.forgeRules.agirlik'), ...Object.values(WEIGHTS).map(w => [w.ad, w.tam || w.ne])];
    }
    async function refund() {
      if (!await ask(txt('workshop.createWorkshop.openForge.refund'), txt('workshop.createWorkshop.openForge.refund.2', { a: emberOpen(getSave()) ? txt('workshop.createWorkshop.openForge.refund.3') : '' }), txt('workshop.createWorkshop.openForge.refund.4')) || !screen.canvas.isConnected) return;
      const back = takeApart(getSave()); persist(); toast(txt('workshop.createWorkshop.openForge.refund.5', { a: tr(back) })); show();
    }
  }

  /* ==================== USTALIK ==================== */
  function openMastery() {
    const waits = (s, b) => GATES.some((_, i) => gateOpen(s.ustalik, b, i) && !s.ustalik.secim[b][i]);
    const s0 = getSave(), pickOf = b => s0.ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id;
    let tab = BRANCHES.find(b => waits(s0, b)) || BRANCHES[0], watched = pickOf(tab); // seçim bekleyen hamle öne gelir
    const screen = showMastery({ onBack });
    const scene = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'yemin', ...vowOf(s), sec: '', tavir: STANCE[tab] }), flip: screen.flip, demo: () => runDemo(screen.canvas, quality, () => ({ id: watched, kit: () => plainOf(getSave()) }), on => screen.pass(on ? RULE[watched].ad : txt('workshop.openMastery.scene.demo'), on)) });
    visit(show, scene.stop); show(); murmur(whisperOf(getSave(), 'ustalik'));

    function show() {
      const s = getSave(), m = s.ustalik, left = pointsLeft(s), all = pointsOf(s.enBolum), { ad: name, olcu, etki, kat } = MASTERY[tab], n = m.puan[tab], full = n >= BRANCH_MAX;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); } show(); };
      screen.show({
        points: left, fight: onward(s), watch: { ad: RULE[watched].ad, ne: RULE[watched].ne },
        rules: () => masteryRules(tab), voice: () => whisperOf(getSave(), 'ustalik'), note: left ? '' : all < POINTS ? txt('workshop.openMastery.show.note.2', { a: pointAct(all + 1) }) : txt('workshop.openMastery.show.note.3'),
        refund: spentPoints(m) ? { text: txt('workshop.show.refund.text.3'), run() { takeBack(s); persist(); toast(txt('workshop.show.refund.run')); show(); } } : null,
        tabs: BRANCHES.map(b => ({ id: b, ico: { vur: 'kilic', atil: 'atil', don: 'don' }[b], ad: MASTERY[b].ad, points: m.puan[b], max: BRANCH_MAX, on: b === tab, wait: waits(s, b), run() { if (b !== tab) { tab = b; watched = getSave().ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id; scene.demo(false); scene.renew(); } show(); } })),
        branch: {
          id: tab, ad: name, points: n, max: BRANCH_MAX, gates: GATES, olcu, now: n ? etki(n) : txt('workshop.show.branch.now'), next: full ? '' : etki(n + 1),
          buy: { text: full ? txt('workshop.branch.buy.text') : left ? txt('workshop.branch.buy.text.2') : txt('workshop.branch.buy.text.3'), off: full || !left, run() { const ok = givePoint(s, tab); if (ok) { scene.demo(false); scene.act('parla'); } change(ok, 'ustalik'); } },
          tiers: kat.map((list, i) => {
            const open = gateOpen(m, tab, i), pick = m.secim[tab][i];
            return {
              open, text: !open ? txt('workshop.branch.tiers.text', { a: GATES[i] }) : pick ? txt('workshop.branch.tiers.text.2', { a: i + 1 }) : txt('workshop.branch.tiers.text.3', { a: i + 1 }), wait: open && !pick,
              list: list.map(r => ({ id: r.id, ad: r.ad, ne: r.ne, on: open && pick === r.id, watched: watched === r.id, run() { watched = r.id; scene.demo(true); change(open && pick !== r.id && setRule(s, tab, i, r.id), 'kritik'); } }))
            };
          })
        }
      });
    }
  }

  const masteryRules = b => [txt('workshop.masteryRules', { a: GATES[0], b: GATES[1], c: GATES[2] }), [MASTERY[b].ad], ...MASTERY[b].kat.flat().map(r => [r.ad, r.tam])];

  return {
    openForge, openMastery, ready,
    /* Menüdeki ve sonuç ekranındaki kısa durumlar */
    forgeNote: s => { const n = ready(s); return cracks(s) ? txt('workshop.createWorkshop.forgeNote') : idle(s) ? txt('workshop.createWorkshop.forgeNote.2') : n ? txt('workshop.createWorkshop.forgeNote.3', { n }) : txt('workshop.createWorkshop.forgeNote.4'); },
    masteryNote: s => { const n = pointsLeft(s); return n ? txt('workshop.createWorkshop.masteryNote', { n }) : unchosen(s.ustalik) ? txt('workshop.createWorkshop.masteryNote.2') : pointsOf(s.enBolum) ? txt('workshop.createWorkshop.masteryNote.3') : txt('workshop.createWorkshop.masteryNote.4'); },
    masteryMark: s => pointsLeft(s) || (unchosen(s.ustalik) ? '!' : '')
  };
}
