/* ============================================================================
 * instinct.js — Kahramanın pasifi: Alaz'ın Kızgın Uç'u ve Sera'nın Akış'ı. Pasif düz güç vermez, stili ödüllendirir: Alaz mesafeyi ve zamanı,
 * Sera kesintisizliği. Sayıları fighter-kits.js → pasif.olcu'dadır. Savaşa yalnızca hooks.js üzerinden bağlanır.
 * ==========================================================================*/
import { alive, breakGuard, hitEnemy, tell } from './combat.js';
import { HERO } from './tuning.js';
import { isComboFinisher } from './forge.js';
import { listen, recall } from './hooks.js';

const swung = n => n.kind === 'vur' || n.kind === 'don';
const show = (w, id, x, y, data) => tell(w, 'pasif', x, y, { id, ...data });
/* power: Kostüm Uyanışı'nın pasife verdiği destek (awaken.js) */
const power = w => w.hero.kit.pasifGuc || 1;
/* Her savaş kendi sayacını tutar. hero.yuk: dolu yük, ekran da onu okur */
const HOOKS = {
  /* Isıtan vuruş patlamaz: ısı, sıradaki savuruşun ilk değdiğine gider. */
  kalkanKir(c, w) {
    const m = recall(w, 'kor', { heated: -1, ready: 0 });
    const land = (w, n) => {
      const h = w.hero; if (!swung(n)) return;
      if (h.yuk && m.heated !== h.strike) {
        h.yuk = 0; w.tally.sparks++; m.ready = w.time + c.rest; const e = n.foe; show(w, 'kor', n.x, n.y, { a: h.aim }); if (!alive(e)) return;
        breakGuard(w, e); hitEnemy(w, e, { dmg: c.dmg * power(w) * h.kit.base.dmg, poise: c.poise * h.kit.base.poise / HERO.swing[0].poise, push: c.push, x: h.x, y: h.y, kind: 'pasif', heavy: true, through: true });
      } else if (!h.yuk && w.time >= m.ready && (n.hazir || n.kind === 'vur' && n.tip >= c.uc)) { h.yuk = 1; m.heated = h.strike; show(w, 'isindi', h.x, h.y); }
    };
    return { isabet: land, blok: land, olum: land };
  },
  /* Yükü harcayan vuruş yeni yük vermez; darbe hepsini siler. */
  gumusKanama(c, w) {
    const m = recall(w, 'akis', { clean: true, counted: -1, spent: -1 });
    const gain = w => { const h = w.hero; if (h.yuk < c.yuk) { h.yuk++; show(w, 'yuk', h.x, h.y, { n: h.yuk }); } };
    const land = (w, n) => {
      const h = w.hero, last = n.kind === 'vur' && isComboFinisher(h.kit, n.step); if (!last && n.kind !== 'don') return;
      if (h.yuk >= c.yuk) { h.yuk = 0; w.tally.sparks++; m.spent = m.counted = h.strike; show(w, 'kanama', h.x, h.y); }
      if (m.spent === h.strike) { if (alive(n.foe)) { n.foe.gumus = c.time; n.foe.gumusBy = Math.max(n.foe.gumusBy, c.dmg * power(w) * h.kit.base.dmg / c.time); } } // o savuruşun kestiği herkes kanar
      else if (last && m.clean && m.counted !== h.strike) { m.counted = h.strike; gain(w); }
    };
    return { savurus(w, n) { if (n.step === 0) m.clean = true; }, isabet: land, blok: land, olum: land, kusursuz: gain, yara(w) { m.clean = false; w.hero.yuk = 0; } };
  }
};
export function joinPassive(w) { const { pasif } = w.hero.kit; if (pasif) listen(w, HOOKS[pasif.is]({ ...pasif.olcu, yuk: pasif.yuk }, w)); }
