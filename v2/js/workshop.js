/* ============================================================================
 * workshop.js — Demirci ve Ustalık: güçlenmenin iki sayfası. Kuralların sayılarını ekran metnine çevirir, seçimi kayda işler.
 * ==========================================================================*/
import { ACTS } from './core/road.js';
import { MAX_LEVEL, PARTS, STAMP_AT, WEIGHTS, blocked, capOf, kitOf, opensAt, priceOf, setStamp, setWeight, spentOn, takeApart, upgrade } from './core/forge.js';
import { BRANCHES, BRANCH_MAX, GATES, MASTERY, gateOpen, givePoint, pointsLeft, pointsOf, setRule, spentPoints, takeBack, trained, unchosen } from './core/mastery.js';
import { ask, toast } from './shell/ui.js';
import { showForge } from './shell/forge-screen.js';
import { showMastery } from './shell/mastery-screen.js';
import { runAnvil, runDemo } from './practice.js';

/* Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları. */
export const gear = s => trained(kitOf(s.demirci), s.ustalik);
const tr = n => n.toLocaleString('tr-TR'), secs = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const RULE = Object.fromEntries(BRANCHES.flatMap(b => MASTERY[b].kat.flat().map(r => [r.id, { ...r, branch: b }])));

/* visit(ad, yenile, durdur): sayfayı lobiye tanıtır • onward(kayıt): savaşa dönüş düğmesi { text, run } • onBack(): menü */
export function createWorkshop({ getSave, persist, audio, quality, visit, onward, onBack }) {
  /* ==================== DEMİRCİ ==================== */
  const ready = s => Object.keys(PARTS).filter(p => !blocked(s, p)).length;
  function openForge() {
    const screen = showForge({ onBack }), stop = runAnvil(screen.canvas, () => gear(getSave()));
    visit(show, stop); show();

    function show() {
      const s = getSave(), d = s.demirci, kit = gear(s), cap = capOf(s.enBolum), back = spentOn(d);
      const change = (ok, sound) => { if (!ok) return; persist(); audio.play(sound); show(); };
      screen.show({
        gold: s.altin, fight: onward(s),
        stats: [['Can', String(kit.hp)], ['Vuruş', kit.swing.map(c => Math.round(c.dmg)).join(' / ')], ['Kritik', `%${Math.round(kit.crit * 100)}`], ['Üç savuruş', `${secs(kit.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0))} sn`]],
        weights: Object.entries(WEIGHTS).map(([id, w]) => ({ id, ad: w.ad, ne: w.ne, on: d.agirlik === id, run: () => change(setWeight(s, id), 'blok') })),
        refund: back ? { text: `Parçaları Sök (${tr(back)} altın geri gelir)`, run: refund } : null,
        parts: Object.entries(PARTS).map(([id, p]) => {
          const level = d.seviye[id], stop = blocked(s, id), price = stop === 'son' || stop === 'kilit' ? 0 : priceOf(level);
          return {
            id, ico: id, ad: p.ad, ne: p.ne, level, max: MAX_LEVEL, cap, now: p.etki(level), next: level < MAX_LEVEL ? p.etki(level + 1) : '', price, blocked: stop,
            why: stop === 'son' ? 'En üst seviye' : stop === 'kilit' ? `Bölüm ${opensAt(level + 1)} açılınca` : stop === 'altin' ? `${tr(price - s.altin)} altın daha gerekiyor.` : '',
            run: () => change(upgrade(s, id), 'dovme'),
            stamps: { open: level >= STAMP_AT, text: `Seviye ${STAMP_AT} olunca iki damgadan birini seçersin: ${p.damga.map(x => x.ad).join(' veya ')}.`, list: p.damga.map(x => ({ id: x.id, ad: x.ad, ne: x.ne, on: d.damga[id] === x.id, run: () => change(setStamp(s, id, x.id), 'kritik') })) }
          };
        })
      });
    }
    async function refund() {
      if (!await ask('Parçalar sökülsün mü?', 'Bütün seviyeler ve damgalar sıfırlanır, harcadığın altının tamamı geri gelir.', 'Evet, sök') || !screen.canvas.isConnected) return;
      const back = takeApart(getSave()); persist(); toast(`${tr(back)} altın geri geldi.`); show();
    }
  }

  /* ==================== USTALIK ==================== */
  function openMastery() {
    const waits = (s, b) => GATES.some((_, i) => gateOpen(s.ustalik, b, i) && !s.ustalik.secim[b][i]);
    const s0 = getSave(), pickOf = b => s0.ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id;
    let tab = BRANCHES.find(b => waits(s0, b)) || BRANCHES[0], watched = pickOf(tab); // seçim bekleyen hamle öne gelir
    const screen = showMastery({ onBack });
    visit(show, runDemo(screen.canvas, quality, () => ({ id: watched, kit: kitOf(getSave().demirci) }), on => screen.pass(on ? RULE[watched].ad : 'Kuralsız', on)));
    show();

    function show() {
      const s = getSave(), m = s.ustalik, left = pointsLeft(s), all = pointsOf(s.enBolum), { ad: name, etki, kat } = MASTERY[tab], n = m.puan[tab], full = n >= BRANCH_MAX;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); } show(); };
      screen.show({
        points: left, fight: onward(s), watch: { ad: RULE[watched].ad, ne: RULE[watched].ne },
        note: left ? 'Puanını bir hamleye ver. 1, 3 ve 5. puanda iki kuraldan birini seçersin.' : all < ACTS ? `Sıradaki puanı Perde ${all + 1} bossu verir.` : 'Açık olan yoldaki bütün puanları aldın.',
        refund: spentPoints(m) ? { text: 'Puanları Geri Al', run() { takeBack(s); persist(); toast('Puanların geri geldi. Seçtiğin kurallar unutulmadı.'); show(); } } : null,
        tabs: BRANCHES.map(b => ({ id: b, ico: { vur: 'kilic', atil: 'atil', don: 'don' }[b], ad: MASTERY[b].ad, points: m.puan[b], max: BRANCH_MAX, on: b === tab, wait: waits(s, b), run() { if (b !== tab) { tab = b; watched = getSave().ustalik.secim[b].find(Boolean) || MASTERY[b].kat[0][0].id; } show(); } })),
        branch: {
          id: tab, ad: name, points: n, max: BRANCH_MAX, gates: GATES, now: n ? etki(n) : 'Puan verilmedi', next: full ? '' : etki(n + 1),
          buy: { text: full ? 'Bu hamlede ustasın' : left ? 'Puan Ver' : 'Puanın yok', off: full || !left, run: () => change(givePoint(s, tab), 'ustalik') },
          tiers: kat.map((list, i) => {
            const open = gateOpen(m, tab, i), pick = m.secim[tab][i];
            return {
              open, text: !open ? `${GATES[i]}. puanda açılır` : pick ? `${i + 1}. kural` : `${i + 1}. kural: birini seç`, wait: open && !pick,
              list: list.map(r => ({ id: r.id, ad: r.ad, ne: r.ne, on: open && pick === r.id, watched: watched === r.id, run() { watched = r.id; change(open && pick !== r.id && setRule(s, tab, i, r.id), 'kritik'); } }))
            };
          })
        }
      });
    }
  }

  return {
    openForge, openMastery, ready,
    /* Menüdeki ve sonuç ekranındaki kısa durumlar */
    forgeNote: s => { const n = ready(s); return n ? `${n} parçayı dövebilirsin` : 'Kılıcını ve zırhını güçlendir'; },
    masteryNote: s => { const n = pointsLeft(s); return n ? `${n} puanın var` : unchosen(s.ustalik) ? 'Seçilmemiş kuralın var' : pointsOf(s.enBolum) ? 'Kurallarını değiştir' : 'İlk puanı Perde 1 bossu verir'; },
    masteryMark: s => pointsLeft(s) || (unchosen(s.ustalik) ? '!' : '')
  };
}
