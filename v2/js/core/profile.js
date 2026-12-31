/* ============================================================================
 * profile.js — Oyuncu Profili'nin tek kaynağı. Ekran buildPlayerProfile'ı, Online açılınca sunucu exportOnlineProfilePayload'ı okur; ikisi
 * de kayda yazmaz. Oyuncunun henüz görmediği hiçbir şey (İkinci Kitap, final, Sonsuz Çember) profilde yoktur.
 * ==========================================================================*/
import { EMBLEMS, ENDINGS, getVisibleProgressionCap, namesOf, oathState } from './story.js';
import { getEndlessEndingProfile } from './endless-ending.js';
import { percentOf } from './dna.js';
import { readWrist } from './wrist.js';
import { FEAT_IDS, MEMORIES, memoriesOf, scoreOf } from './feats.js';
import { winRate } from './record.js';
import { titleOf } from './showcase.js';
import { FRAMES, frameOf, onlineOpen, ONLINE_AT } from './goods.js';
import { forgeName } from './embers.js';
import { txt } from './i18n.js';

export const PROFILE_VERSION = 1; // Online'a giden biçim değişince artar
const EMBLEM = Object.freeze({ tam: EMBLEMS.tam, kirik: EMBLEMS.kirik, onarilmis: EMBLEMS.onarilmis });
export function buildPlayerProfile(save) {
  const { hikaye: h, sicil: r, sonsuz } = save, cap = getVisibleProgressionCap(save), two = cap.kademe >= 2, wrist = readWrist(save), ending = cap.sonsuz ? h.finalSecimi : null, levels = Object.values(save.demirci.seviye);
  return {
    ad: namesOf(save).sen, kahraman: h.seciliKarakter || 'alaz', kostum: save.kostum.secili, unvan: { id: save.vitrin.secili.unvan, ad: titleOf(save) }, cerceve: { id: frameOf(save), ad: FRAMES[frameOf(save)].ad }, muhur: EMBLEM[oathState(save)],
    online: { hazir: onlineOpen(save), bolum: Math.min(save.enBolum, ONLINE_AT), of: ONLINE_AT },
    bolum: { en: Math.min(save.enBolum, cap.bolum), of: cap.bolum }, kitap: two ? 2 : 1,
    savas: { zafer: r.zafer, yenilgi: r.yenilgi, oran: winRate(r), buyukBoss: r.buyuk, lekesiz: r.lekesiz, enSeri: r.enSeri, ayna: r.ayna, sure: r.sure },
    ani: two ? { var: memoriesOf(save), of: MEMORIES } : null, basarim: { puan: scoreOf(save), acik: r.acik.length, of: FEAT_IDS.length },
    ocak: { ad: two ? forgeName(save) : txt('profile.buildPlayerProfile.ocak.ad'), seviye: levels.reduce((a, b) => a + b, 0), en: Math.max(...levels) },
    bilek: { hazir: wrist.hazir, tarz: wrist.tarz, ad: wrist.ad, soz: wrist.soz, oda: wrist.ornek }, dna: percentOf(h.dna),
    final: ending ? { id: ending, ad: ENDINGS[ending].son, rozet: getEndlessEndingProfile(ending).rozet, renk: getEndlessEndingProfile(ending).renk } : null,
    sonsuz: cap.sonsuz ? { dalga: sonsuz.sonsuzEnYuksekDalga, boss: sonsuz.sonsuzBoss, tassiz: sonsuz.muhurTasiCakmadanEnYuksekDalga } : null
  };
}
/* Sunucuya gidecek sade paket. Altın, Kırık, ayar, cihaz bilgisi ve kaydın kendisi bilerek yoktur. */
export function exportOnlineProfilePayload(save) {
  const p = buildPlayerProfile(save);
  return {
    v: PROFILE_VERSION, hazir: p.online.hazir, oyuncu: { ad: p.ad, kahraman: p.kahraman, kostum: p.kostum, unvan: p.unvan.id, cerceve: p.cerceve.id, muhur: p.muhur },
    ilerleme: { bolum: p.bolum.en, kitap: p.kitap, ocak: p.ocak.en, ani: p.ani?.var ?? 0, basarimPuani: p.basarim.puan }, savas: { ...p.savas },
    dna: { ornek: save.hikaye.dna.ornek, tarz: p.bilek.tarz, ...p.dna }, final: p.final?.id ?? null, sonsuz: p.sonsuz && { ...p.sonsuz }
  };
}
