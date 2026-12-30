/* ============================================================================
 * arsenal.js — Rünler sayfası: hangi savuruşa hangi element, hangi tepkime. Kuralların sayılarını ekran metnine çevirir,
 * seçimi kayda işler.
 * ==========================================================================*/
import { TRAPS } from './core/tuning.js';
import { kitOf } from './core/forge.js';
import { buy, passed } from './core/unlock.js';
import { ELEMENTS, REACTIONS, SLOTS, TRAP_RUNE, activeRunes, reachable, reactionOf, runeLock, setRune, slotOpen } from './core/runes.js';
import { showRunes } from './shell/rune-screen.js';
import { portrait, runRune } from './practice.js';

const tr = n => n.toLocaleString('tr-TR');
const SLOT_NAME = ['1. savuruş', '2. savuruş', '3. ve DÖN'];

/* visit(yenile, durdur): sayfayı lobiye tanıtır • onward(kayıt): savaşa dönüş düğmesi { text, run } • onBack(): menü */
export function createArsenal({ getSave, persist, audio, quality, visit, onward, onBack }) {
  /* ==================== RÜNLER ==================== */
  const emptySlot = s => s.runler.yuva.findIndex((id, i) => !id && slotOpen(s, i)), onSale = s => Object.keys(ELEMENTS).filter(id => runeLock(s, id) === 'al').length;
  function openRunes() {
    const s0 = getSave(), faces = Object.keys(TRAP_RUNE).map(kind => ({ face: portrait(kind, 40), ad: TRAPS[kind].ad, el: TRAP_RUNE[kind], elAd: ELEMENTS[TRAP_RUNE[kind]].ad }));
    let slot = Math.max(0, emptySlot(s0)), looked = s0.runler.yuva[slot] || Object.keys(ELEMENTS).find(id => runeLock(s0, id) === 'al') || 'kor', watched = reachable(activeRunes(s0))[0] || 'buhar';
    const screen = showRunes({ onBack });
    visit(show, runRune(screen.canvas, quality, () => ({ id: watched, kit: kitOf(getSave().demirci) }))); show();

    function show() {
      const s = getSave(), { yuva } = s.runler, live = reachable(activeRunes(s)), lock = runeLock(s, looked), e = ELEMENTS[looked], open = slotOpen(s, slot), here = yuva[slot] === looked;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); } show(); };
      screen.show({
        fight: onward(s), watch: { ad: REACTIONS[watched].ad, ne: REACTIONS[watched].ne, of: REACTIONS[watched].of }, gold: s.altin,
        slots: yuva.map((id, i) => ({ id: i, el: id, ad: SLOT_NAME[i], text: !slotOpen(s, i) ? `Perde ${SLOTS[i]} bitince` : id ? ELEMENTS[id].ad : 'Boş', open: slotOpen(s, i), on: i === slot, run() { slot = i; if (id) looked = id; show(); } })),
        elements: Object.entries(ELEMENTS).map(([id, x]) => { const l = runeLock(s, id); return { id, ad: x.ad, on: id === looked, worn: yuva.includes(id), lock: l, price: x.altin, text: l === 'yol' ? `Perde ${x.perde} bitince` : l ? '' : yuva.includes(id) ? 'Takılı' : 'Senin', run: () => look(id, l) }; }),
        pick: {
          ad: e.ad, ne: e.ne, price: lock === 'al' || lock === 'altin' ? e.altin : 0, off: !open || lock === 'yol' || lock === 'altin',
          quiet: here, text: !open || lock === 'yol' ? 'Kilitli' : lock ? 'Al ve Tak' : here ? 'Çıkar' : 'Tak',
          why: !open ? `Bu yuva Perde ${SLOTS[slot]} bitince açılır.` : lock === 'yol' ? `${e.ad}, Perde ${e.perde} bitince alınabilir.` : lock === 'altin' ? `${tr(e.altin - s.altin)} altın daha gerekiyor.` : '',
          run: take
        },
        reactions: Object.entries(REACTIONS).map(([id, r]) => ({ id, ad: r.ad, ne: r.ne, of: r.of, live: live.includes(id), on: id === watched, run() { watched = id; show(); } })),
        traps: faces.map(f => ({ ...f, live: activeRunes(s).some(Boolean) }))
      });
      /* Senin olan element hemen takılır, takılı olan çıkar; olmayana yalnızca bakılır. */
      function look(id, locked) { looked = id; if (locked || !open) show(); else put(yuva[slot] === id ? '' : id); }
      function take() { if (lock === 'al' && !buy(s, e, looked, s.runler.acik)) return; put(here ? '' : looked, lock === 'al' ? 'dovme' : ''); }
      /* Takılan rün boş yuvaya geçer ve kurduğu tepkime sahnede oynar. */
      function put(id, sound) {
        const ok = setRune(s, slot, id); if (!ok) return change(false);
        const pair = id && yuva.map((x, i) => (i === slot || !x ? '' : reactionOf(id, x))).find(Boolean); if (pair) watched = pair;
        const next = id ? emptySlot(s) : -1; if (next >= 0) slot = next;
        change(true, sound || (id ? 'kritik' : 'dokun'));
      }
    }
  }
  return {
    openRunes,
    /* Menüdeki kısa durumlar */
    runeNote: s => (!passed(s) ? 'İlk yuvayı Perde 1 bossu açar' : emptySlot(s) >= 0 ? 'Boş yuvan var' : onSale(s) ? `${onSale(s)} yeni element alabilirsin` : 'Rünlerini değiştir'),
    runeMark: s => (emptySlot(s) >= 0 || onSale(s) ? '!' : '')
  };
}
