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

const tr = n => n.toLocaleString('tr-TR'), secs = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const RULE = Object.fromEntries(BRANCHES.flatMap(b => MASTERY[b].kat.flat().map(r => [r.id, { ...r, branch: b }])));

/* visit(ad, yenile, durdur): sayfayı lobiye tanıtır • mark(an): sığınağa dönünce ortak bundan söz eder • onward(kayıt): savaşa dönüş düğmesi { text, run } • onBack(): menü • ads: ödüllü düğmeler (ads-room.js) */
const STANCE = { vur: 'savur', atil: 'gard', don: 'guc' }; // seçili hamlenin duruşu
export function createWorkshop({ getSave, mark = () => {}, persist, audio, quality, visit, onward, onBack, ads = null }) {
  /* ==================== DEMİRCİ ==================== */
  const cracks = s => (emberOpen(s) ? EMBER_PARTS.filter(p => !emberBlocked(s, p)).length : 0), idle = s => EMBER_PARTS.some(p => s.kirilim.kademe[p] && !s.kirilim.secim[p]);
  const ready = s => Object.keys(PARTS).filter(p => !blocked(s, p)).length + cracks(s);
  function openForge() {
    const screen = showForge({ title: forgeName(getSave()), onBack }), tab = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'demirci' }), onHit: () => audio.play('dovme') }); // çınlama çekicin değdiği ana aittir
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'demirci'));

    function show() {
      const s = getSave(), d = s.demirci, kit = gearOf(s), cap = capOf(s.enBolum), back = spentOn(d), melt = shardsIn(d);
      const change = (ok, sound) => { if (!ok) return; persist(); if (sound === 'dovme') tab.act('dov'); else audio.play(sound); show(); };
      screen.show({
        gold: s.altin, embers: emberOpen(s) ? shardsLeft(s) : null, shards: s.kirik, fight: onward(s), spark: ads && { ad: 'Günlük Kırık Kıvılcımı', ne: 'Örsten sıçrayan küçük bir kırık. İsteğe bağlıdır; Kırık yine Ayna Düellosu\'ndan gelir.', offer: ads.spark(show) },
        stats: [['Can', tr(kit.hp)], ['Vuruş', kit.swing.map(c => Math.round(c.dmg)).join(' / ')], ['Kritik', `%${Math.round(kit.crit * 100)}`], ['Tam zincir', `${secs(kit.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0))} sn`]],
        weights: Object.entries(WEIGHTS).map(([id, w]) => ({ id, ad: w.ad, ne: w.ne, on: d.agirlik === id, run: () => change(setWeight(s, id), 'blok') })),
        refund: back ? { text: `Parçaları Sök (${tr(back)} altın${melt ? ` ve ${melt} Kırık` : ''} geri gelir)`, run: refund } : null,
        parts: Object.entries(PARTS).map(([id, p]) => {
          const level = d.seviye[id], stop = blocked(s, id), shut = stop === 'son' || stop === 'kilit', price = shut ? 0 : priceOf(level), shards = shut ? 0 : shardPrice(level);
          const from = cap > DEEP && level >= DEEP ? DEEP : level < CORE || cap <= CORE ? 0 : CORE; // şerit yalnızca içinde olduğun dönemi çizer
          return {
            id, ico: id, ad: p.ad, ne: p.ne, level, max: { 0: CORE, [CORE]: DEEP, [DEEP]: MAX_LEVEL }[from], from, cap, now: p.etki(level), next: level < MAX_LEVEL ? p.etki(level + 1) : '', price, shards, blocked: stop,
            why: stop === 'son' ? 'Ocağın son közü' : stop === 'kilit' ? `Bölüm ${opensAt(level + 1)} açılınca` : stop === 'altin' ? `${tr(price - s.altin)} altın daha gerekiyor.` : stop === 'kirik' ? `${shards - s.kirik} Kırık daha gerekiyor. Kırık, Ayna Düellosu'ndan gelir.` : '',
            run() { const ok = upgrade(s, id); if (ok) mark('demirci'); change(ok, 'dovme'); },
            stamps: { open: level >= STAMP_AT, text: `Seviye ${STAMP_AT} olunca iki damgadan birini seçersin: ${p.damga.map(x => x.ad).join(' veya ')}.`, list: p.damga.map(x => ({ id: x.id, ad: x.ad, ne: x.ne, on: d.damga[id] === x.id, run: () => change(setStamp(s, id, x.id), 'kritik') })) },
            ember: emberOpen(s) ? fracture(s, id, change) : null
          };
        })
      });
    }
    /* Kademe geri alınmaz: bedeli düğmenin üstünde durur. Kırılmamış parçada iki seçenek ilk kademesiyle okunur. */
    function fracture(s, id, change) {
      const tier = s.kirilim.kademe[id], stop = emberBlocked(s, id), short = { oz: 'Yeni özü perdenin bossu verir.', altin: `${tr(COST.altin[tier] - s.altin)} altın daha gerekiyor.`, kirik: `${COST.kirik[tier] - s.kirik} Kırık daha gerekiyor.` };
      return {
        tier, max: TIERS, blocked: stop, cost: stop === 'son' ? null : { oz: COST.oz[tier], altin: COST.altin[tier], kirik: COST.kirik[tier] }, why: short[stop] || '', run: () => change(forgeEmber(s, id), 'dovme'),
        list: EMBERS[id].map(r => ({ id: r.id, ad: r.ad, ne: r.ne(Math.max(0, tier - 1)), on: tier > 0 && s.kirilim.secim[id] === r.id, off: !tier, run: () => change(setEmber(s, id, r.id), 'kritik') }))
      };
    }
    async function refund() {
      if (!await ask('Parçalar sökülsün mü?', `Bütün seviyeler ve damgalar sıfırlanır, harcadığın altının ve Kırık'ın tamamı geri gelir.${emberOpen(getSave()) ? ' Kırılımların kalır.' : ''}`, 'Evet, sök') || !screen.canvas.isConnected) return;
      const back = takeApart(getSave()); persist(); toast(`${tr(back)} altın geri geldi.`); show();
    }
  }

  /* ==================== USTALIK ==================== */
  function openMastery() {
    const waits = (s, b) => GATES.some((_, i) => gateOpen(s.ustalik, b, i) && !s.ustalik.secim[b][i]);
    const s0 = getSave(), pickOf = b => s0.ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id;
    let tab = BRANCHES.find(b => waits(s0, b)) || BRANCHES[0], watched = pickOf(tab); // seçim bekleyen hamle öne gelir
    const screen = showMastery({ onBack });
    const scene = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'yemin', ...vowOf(s), sec: '', tavir: STANCE[tab] }), flip: screen.flip, demo: () => runDemo(screen.canvas, quality, () => ({ id: watched, kit: () => plainOf(getSave()) }), on => screen.pass(on ? RULE[watched].ad : 'Kuralsız', on)) });
    visit(show, scene.stop); show(); murmur(whisperOf(getSave(), 'ustalik'));

    function show() {
      const s = getSave(), m = s.ustalik, left = pointsLeft(s), all = pointsOf(s.enBolum), { ad: name, etki, kat } = MASTERY[tab], n = m.puan[tab], full = n >= BRANCH_MAX;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); } show(); };
      screen.show({
        points: left, fight: onward(s), watch: { ad: RULE[watched].ad, ne: RULE[watched].ne },
        note: left ? 'Puanını bir hamleye ver. 1, 3 ve 5. puanda iki kuraldan birini seçersin.' : all < POINTS ? `Sıradaki puanı Perde ${pointAct(all + 1)} bossu verir.` : 'Bütün puanları aldın.',
        refund: spentPoints(m) ? { text: 'Puanları Geri Al', run() { takeBack(s); persist(); toast('Puanların geri geldi. Seçtiğin kurallar unutulmadı.'); show(); } } : null,
        tabs: BRANCHES.map(b => ({ id: b, ico: { vur: 'kilic', atil: 'atil', don: 'don' }[b], ad: MASTERY[b].ad, points: m.puan[b], max: BRANCH_MAX, on: b === tab, wait: waits(s, b), run() { if (b !== tab) { tab = b; watched = getSave().ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id; scene.demo(false); scene.renew(); } show(); } })),
        branch: {
          id: tab, ad: name, points: n, max: BRANCH_MAX, gates: GATES, now: n ? etki(n) : 'Puan verilmedi', next: full ? '' : etki(n + 1),
          buy: { text: full ? 'Bu hamlede ustasın' : left ? 'Puan Ver' : 'Puanın yok', off: full || !left, run() { const ok = givePoint(s, tab); if (ok) { scene.demo(false); scene.act('parla'); } change(ok, 'ustalik'); } },
          tiers: kat.map((list, i) => {
            const open = gateOpen(m, tab, i), pick = m.secim[tab][i];
            return {
              open, text: !open ? `${GATES[i]}. puanda açılır` : pick ? `${i + 1}. kural` : `${i + 1}. kural: birini seç`, wait: open && !pick,
              list: list.map(r => ({ id: r.id, ad: r.ad, ne: r.ne, on: open && pick === r.id, watched: watched === r.id, run() { watched = r.id; scene.demo(true); change(open && pick !== r.id && setRule(s, tab, i, r.id), 'kritik'); } }))
            };
          })
        }
      });
    }
  }

  return {
    openForge, openMastery, ready,
    /* Menüdeki ve sonuç ekranındaki kısa durumlar */
    forgeNote: s => { const n = ready(s); return cracks(s) ? 'Ocakta kırılacak parçan var' : idle(s) ? 'Seçilmemiş kırılımın var' : n ? `${n} parçayı dövebilirsin` : 'Kılıcını ve zırhını güçlendir'; },
    masteryNote: s => { const n = pointsLeft(s); return n ? `${n} puanın var` : unchosen(s.ustalik) ? 'Seçilmemiş kuralın var' : pointsOf(s.enBolum) ? 'Kurallarını değiştir' : 'İlk puanı Perde 1 bossu verir'; },
    masteryMark: s => pointsLeft(s) || (unchosen(s.ustalik) ? '!' : '')
  };
}
