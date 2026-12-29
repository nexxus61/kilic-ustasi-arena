/* ============================================================================
 * core.js — Çekirdek: 12 sistemi takan, kontratı uygulayan çatı. Sistem kendi dosyasında yaşar ve oyuna yalnızca
 * burada verilen `ctx` üzerinden dokunur; izni olmayan yetenek `ctx`te hiç bulunmaz.
 * Savaş motoru Faz B'de buraya bağlanır. Tarayıcıya ait hiçbir şey bilmez.
 * ==========================================================================*/
import { CORE, SYSTEMS, EVENTS, systemOf } from './contract.js';
import { createBus } from './event-bus.js';
import { createHealingBudget } from './healing-budget.js';
import { resolveStats, clampWorld } from './stats.js';
import { GOLD_CAP, freshSave } from './save-schema.js';
import { assertPorts, silentPorts } from './ports.js';

/* Sistem: { id, start(ctx), load(), update(dt) }; id dışında hepsi isteğe bağlı.
 * start: bir kez, bağlanırken • load: kayıt (yeniden) yüklenince; katkılar burada yazılır • update: savaşta her karede. */
export function createCore({ ports = silentPorts(), save = freshSave(), onProblem } = {}) {
  assertPorts(ports);
  const problem = onProblem || (text => ports.log.write('kontrat', text));
  const bus = createBus({ onProblem: problem });
  const healing = createHealingBudget();
  const hero = { can: 1, maxCan: 1 }; // Faz B: savaş motoru yönetir
  const systems = new Map();
  let contributions = {}, stats, statStage = 0, dirty = false;

  const recalc = () => { statStage = save.bolumler.enBolum; ({ stats } = resolveStats(contributions, statStage)); };
  recalc();

  function earn(source, amount) {
    const n = Math.floor(amount);
    if (!(n > 0) || !Number.isFinite(n)) return 0;
    const given = Math.min(n, GOLD_CAP - save.cuzdan.altin);
    save.cuzdan.altin += given; dirty = true;
    if (given > 0) bus.emit(CORE, 'altin_kazanildi', { miktar: given, kaynak: source });
    return given;
  }
  function spend(amount) {
    if (!Number.isInteger(amount) || amount < 0 || amount > save.cuzdan.altin) return false;
    save.cuzdan.altin -= amount; dirty = true;
    return true;
  }

  function contextFor(def) {
    const { id } = def, emits = Object.values(EVENTS).some(ev => ev.yayan.includes(id));
    return Object.freeze({
      id,
      on: (name, fn) => bus.on(id, name, fn),
      get drawer() { return save[id]; },        // yalnızca kendi çekmecesi
      get stage() { return save.bolumler.enBolum; },
      /* Çekmece değişti: bir sonraki güvenli anda yazılsın. Yeni bölüm açıldıysa kalıcı tavan da yükselir. */
      touch() { dirty = true; if (save.bolumler.enBolum !== statStage) recalc(); },
      ...(emits && { emit: (name, data) => bus.emit(id, name, data) }),
      ...(def.katman && { contribute(map) {     // sistemin bütün katkısı; öncekinin yerine geçer
        for (const key of Object.keys(map)) if (!(key in def.stat)) throw new Error(`${id}, ${key} statına dokunamaz (contract.js → stat)`);
        contributions = { ...contributions, [id]: { ...map } };
        recalc();
      } }),
      ...(def.dunya.length && { world(key, value) {
        if (!def.dunya.includes(key)) throw new Error(`${id}, ${key} değerini belirleyemez (contract.js → dunya)`);
        return clampWorld(key, value);
      } }),
      ...(def.iyilesme > 0 && { heal(amount) {  // can puanı ister, gerçekten verileni döner
        const given = healing.request(id, amount, hero.can, hero.maxCan);
        hero.can += given;
        return given;
      } }),
      ...((def.cuzdan === 'kazanir' || def.cuzdan === 'ikisi') && { earn: amount => earn(id, amount) }),
      ...((def.cuzdan === 'harcar' || def.cuzdan === 'ikisi') && { spend })
    });
  }

  /* Bütçe, odayı dinleyen ilk sistemden önce yenilenir. Oda bitince kapanmaz: oda sonu iyileşmesi de o odanın kalanından düşer. */
  bus.on(CORE, 'oda_basladi', e => healing.start(e.tur));
  bus.on(CORE, 'yenilgi', () => healing.stop());

  return {
    bus, healing, hero,
    get stats() { return stats; },
    get save() { return save; },
    get attached() { return [...systems.keys()]; },
    attach(system) {
      const def = systemOf(system.id);
      if (!def) throw new Error(`Kontratta olmayan sistem: ${system.id}`);
      if (systems.has(system.id)) throw new Error(`Sistem iki kez takıldı: ${system.id}`);
      systems.set(system.id, system);
      system.start?.(contextFor(def));
      system.load?.();
    },
    update(dt) {
      healing.tick(dt);
      for (const def of SYSTEMS) systems.get(def.id)?.update?.(dt);
    },
    /* Kayıt değişti (sıfırlama, başka sekme): sistemler katkılarını yeni çekmeceden yeniden yazar. Yazılacak bir şey doğurmaz;
     * yoksa iki sekme aynı kaydı durmadan birbirine geri yazardı. Sıfırlayan, kaydı kendisi yazar. */
    replaceSave(next) {
      save = next; contributions = {}; dirty = false; recalc();
      for (const def of SYSTEMS) systems.get(def.id)?.load?.();
    },
    /* Değişmeyen kayıt yazılmaz. */
    persist() {
      if (!dirty) return false;
      dirty = !ports.store.save(save);
      return !dirty;
    }
  };
}
