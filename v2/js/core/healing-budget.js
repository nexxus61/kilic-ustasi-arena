/* ============================================================================
 * healing-budget.js — Oyuncunun canını artıran her şeyin geçtiği tek kapı. Demirci yenilemesi, tılsım, rün,
 * kostüm, ustalık, kart ve son nefes aynı havuzdan içer; sayılar contract.js → HEALING'dedir.
 * ==========================================================================*/
import { HEALING, SYSTEMS } from './contract.js';

/* İstek sırayla dört sınırdan geçer: eksik can, havuzda kalan, oda tavanında kalan, kaynağın kendi payında kalan.
 * Karşılanmayan kısım yanar, sonraya birikmez: kritik anda patlayan bir iyileşme deposu oluşmasın. */
export function createHealingBudget() {
  const share = Object.fromEntries(SYSTEMS.filter(s => s.iyilesme > 0).map(s => [s.id, s.iyilesme]));
  const used = Object.fromEntries(Object.keys(share).map(id => [id, 0]));
  let pool = 0, room = 0; // oda başlamadan kimse iyileştiremez
  return {
    /* kind: ROOM_KINDS'ten biri. Tanınmayan tür en dar tavanı alır. */
    start(kind) {
      pool = HEALING.havuz;
      room = HEALING.tavan[kind] ?? Math.min(...Object.values(HEALING.tavan));
      for (const id in used) used[id] = 0;
    },
    /* Oyuncu düştü: bir sonraki odaya kadar kimse iyileştiremez. */
    stop() { pool = room = 0; },
    tick(dt) { if (dt > 0 && room > 0) pool = Math.min(HEALING.havuz, pool + HEALING.dolum * dt); },
    /* amount ve dönen değer can puanıdır; oranlar o anki maxHp'ye göre işler. */
    request(source, amount, hp, maxHp) {
      if (!(amount > 0) || !(maxHp > 0) || !Number.isFinite(amount) || !(source in share)) return 0;
      const part = Math.min(amount / maxHp, (maxHp - hp) / maxHp, pool, room, share[source] - used[source]);
      if (!(part > 0)) return 0;
      pool -= part; room -= part; used[source] += part;
      return part * maxHp;
    },
    /* { havuz, kalan, kaynak: { sistem: kullanılan pay } } */
    report() { return { havuz: pool, kalan: room, kaynak: { ...used } }; }
  };
}
