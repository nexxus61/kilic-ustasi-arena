/* ============================================================================
 * profile.js — Oyuncu Profili'nin tek kaynağı. Ekran buildPlayerProfile'ı, Online açılınca sunucu exportOnlineProfilePayload'ı okur; ikisi
 * de kayda yazmaz. Oyuncunun henüz görmediği hiçbir şey (İkinci Kitap, final, Sonsuz Çember) profilde yoktur.
 * ==========================================================================*/
import { EMBLEMS, ENDINGS, getVisibleProgressionCap, namesOf, oathState } from './story.js';
import { getEndlessEndingProfile } from './endless-ending.js';
import { percentOf } from './dna.js';
import { STYLES, readWrist } from './wrist.js';
import { FEATS, FEAT_IDS, MEMORIES, badgeRank, hasFeat, memoriesOf, scoreOf } from './feats.js';
import { BADGES, winRate } from './record.js';
import { SHELVES, titleOf } from './showcase.js';
import { isOutfit, lookName, visibleLook } from './outfits.js';
import { isCostume } from './costumes.js';
import { FRAMES, frameOf, onlineOpen, ONLINE_AT } from './goods.js';
import { forgeName } from './embers.js';
import { txt } from './i18n.js';

export const PROFILE_VERSION = 2; // Online'a giden biçim değişince artar. 2: görünüm, Vitrin parçaları ve rozetler
const EMBLEM = Object.freeze({ tam: EMBLEMS.tam, kirik: EMBLEMS.kirik, onarilmis: EMBLEMS.onarilmis });
const finalOf = id => { const { rozet, renk } = getEndlessEndingProfile(id); return { id, ad: ENDINGS[id].son, rozet, renk }; };
/* Kartın rozeti */
const badge = id => ({ id, ad: FEATS[id].ad, puan: FEATS[id].puan, grup: FEATS[id].grup, maden: badgeRank(id) });
export function buildPlayerProfile(save) {
  const { hikaye: h, sicil: r, sonsuz } = save, cap = getVisibleProgressionCap(save), two = cap.kademe >= 2, wrist = readWrist(save), ending = cap.sonsuz ? h.finalSecimi : null, levels = Object.values(save.demirci.seviye);
  return {
    ad: namesOf(save).sen, kahraman: h.seciliKarakter || 'alaz', kostum: save.kostum.secili, gorunum: { id: visibleLook(save), ad: lookName(visibleLook(save)) }, parca: { iz: save.vitrin.secili.iz, parilti: save.vitrin.secili.parilti, amblem: save.vitrin.secili.amblem }, rozet: save.sicil.rozet.map(id => (id && hasFeat(save, id) ? badge(id) : null)), unvan: { id: save.vitrin.secili.unvan, ad: titleOf(save) }, cerceve: { id: frameOf(save), ad: FRAMES[frameOf(save)].ad }, muhur: EMBLEM[oathState(save)],
    online: { hazir: onlineOpen(save), bolum: Math.min(save.enBolum, ONLINE_AT), of: ONLINE_AT },
    bolum: { en: Math.min(save.enBolum, cap.bolum), of: cap.bolum }, kitap: two ? 2 : 1,
    savas: { zafer: r.zafer, yenilgi: r.yenilgi, oran: winRate(r), buyukBoss: r.buyuk, lekesiz: r.lekesiz, enSeri: r.enSeri, ayna: r.ayna, sure: r.sure },
    ani: two ? { var: memoriesOf(save), of: MEMORIES } : null, basarim: { puan: scoreOf(save), acik: r.acik.length, of: FEAT_IDS.length },
    ocak: { ad: two ? forgeName(save) : txt('profile.buildPlayerProfile.ocak.ad'), seviye: levels.reduce((a, b) => a + b, 0), en: Math.max(...levels) },
    bilek: { hazir: wrist.hazir, tarz: wrist.tarz, ad: wrist.ad, soz: wrist.soz, oda: wrist.ornek }, dna: percentOf(h.dna),
    final: ending ? finalOf(ending) : null,
    sonsuz: cap.sonsuz ? { dalga: sonsuz.sonsuzEnYuksekDalga, boss: sonsuz.sonsuzBoss, tassiz: sonsuz.muhurTasiCakmadanEnYuksekDalga } : null
  };
}
/* Sunucuya gidecek sade paket. Altın, Kırık, ayar, cihaz bilgisi ve kaydın kendisi bilerek yoktur. */
export function exportOnlineProfilePayload(save) {
  const p = buildPlayerProfile(save);
  return {
    v: PROFILE_VERSION, hazir: p.online.hazir, oyuncu: { ad: p.ad, kahraman: p.kahraman, kostum: p.kostum, gorunum: p.gorunum.id, ...p.parca, unvan: p.unvan.id, cerceve: p.cerceve.id, muhur: p.muhur, rozet: p.rozet.filter(Boolean).map(x => x.id) },
    ilerleme: { bolum: p.bolum.en, kitap: p.kitap, ocak: p.ocak.en, ani: p.ani?.var ?? 0, basarimPuani: p.basarim.puan }, savas: { ...p.savas },
    dna: { ornek: save.hikaye.dna.ornek, tarz: p.bilek.tarz, ...p.dna }, final: p.final?.id ?? null, sonsuz: p.sonsuz && { ...p.sonsuz }
  };
}
/* Rakibin gördüğü kart yalnızca o paketten kurulur: pakette olmayan kartta da yoktur. Online'da karşıdakinin paketi de buradan okunur; tanınmayan kimlik (daha yeni sürüm) sade hâline düşer. */
export function cardOf({ oyuncu: o, ilerleme: y, savas: w, dna, final, sonsuz }) {
  const own = (table, id, plain) => (Object.hasOwn(table, id) ? id : plain), unvan = own(SHELVES.unvan.liste, o.unvan, 'cirak'), cerceve = own(FRAMES, o.cerceve, 'sade'), kostum = isCostume(o.kostum) ? o.kostum : 'kizil', son = final && Object.hasOwn(ENDINGS, final) ? final : '';
  return {
    ad: o.ad, kahraman: o.kahraman, kostum, gorunum: isCostume(o.gorunum) || isOutfit(o.gorunum) ? o.gorunum : kostum, iz: own(SHELVES.iz.liste, o.iz, 'gumus'), parilti: own(SHELVES.parilti.liste, o.parilti, 'sade'), amblem: own(SHELVES.amblem.liste, o.amblem, 'kilic'), muhur: o.muhur, unvan: { id: unvan, ad: SHELVES.unvan.liste[unvan].ad }, cerceve: { id: cerceve, ad: FRAMES[cerceve].ad },
    rozet: o.rozet.filter(id => Object.hasOwn(FEATS, id)).slice(0, BADGES).map(badge), tarz: dna.tarz && Object.hasOwn(STYLES, dna.tarz) ? { id: dna.tarz, ad: STYLES[dna.tarz].ad } : null, final: son ? finalOf(son) : null,
    bolum: y.bolum, puan: y.basarimPuani, zafer: w.zafer, yenilgi: w.yenilgi, oran: w.oran, ayna: w.ayna, seri: w.enSeri, dalga: sonsuz?.dalga ?? 0
  };
}
export const rivalCard = save => cardOf(exportOnlineProfilePayload(save));
