/* ============================================================================
 * testbed.js — Test Modu'nun kaydı: gerçek kaydın, istenen bölüme gelmiş bir kopyası. Kopya hiçbir zaman saklanmaz; gerçek kayda dokunulmaz.
 * Kuralları esnetmez: her şey oyunun kendi onarımından (openSave) geçer, o bölümde açılamayacak olan yine kapalı kalır.
 * ==========================================================================*/
import { COSTUMES, STEPS } from './costumes.js';
import { CHARMS } from './charms.js';
import { capOf, PARTS } from './forge.js';
import { ELEMENTS } from './runes.js';
import { OPEN, isBoss } from './road.js';
import { RANK, ULTIS } from './ulti.js';
import { chooseEnding, isHero, previewStory } from './story.js';
import { openSave } from './save.js';

export const TEST_PURSE = 1e7; // denenen her şeye yetsin
/* bolum: sıradaki oda (1–1000) • kahraman • tam: güçler o bölümün izin verdiği en yüksekte • son: final kimliği; Taht geçilmiş, seçim yapılmış sayılır */
export function testSave(save, { bolum = 1, kahraman = save.hikaye.seciliKarakter, tam = false, son = '' } = {}) {
  const n = Math.max(1, Math.min(OPEN, Math.floor(bolum) || 1)), s = previewStory(save, son ? OPEN : n - 1, isHero(kahraman) ? kahraman : 'alaz'); s.altin = s.kirik = TEST_PURSE;
  if (son) chooseEnding(s, son); else s.kosu = n > 1 && !isBoss(n - 1) ? { bolum: n, can: 1 } : null; // perdenin ilk odası zaten baştan başlar
  if (tam) {
    const cap = capOf(s.enBolum); for (const p of Object.keys(PARTS)) s.demirci.seviye[p] = cap;
    for (const id of Object.keys(COSTUMES)) s.kostum.seviye[id] = STEPS.max; s.ayna.gecti = 99;
    s.runler.acik = Object.keys(ELEMENTS); s.tilsim.acik = Object.keys(CHARMS); s.ulti.acik = Object.keys(ULTIS); for (const id of Object.keys(ULTIS)) for (const k of ['altin', 'kirik']) s.ulti[k][id] = RANK[k].max;
  }
  delete s.sicil; return openSave(s).save; // sicil ve başarımlar istenen bölüme göre yeniden türer
}
