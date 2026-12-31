/* ============================================================================
 * ads-room.js — Ödüllü düğmelerin aklı: kuralı core/ads.js'ten okur, reklamı gösterir, ödülü kayda işler. Hiçbir şeyi kendiliğinden açmaz:
 * her reklam bir düğmenin run'ından başlar. Reklam ağı dışarıdan gelen play işlevidir (main.js).
 * ==========================================================================*/
import { ADS, adFree, adLeft, boostGold, boostShard, chanceOpen, claimAid, claimBoost, claimChance, claimSpark, claimSwap, forgeAid, rollAds, sparkShards, watchAd } from './core/ads.js';
import { swapTask, taskDone, taskText } from './core/daily.js';
import { toast } from './shell/ui.js';

const tr = n => n.toLocaleString('tr-TR');

/* play(ödülün sözü): reklamı gösterir, sonuna kadar izlendiyse true • today(): cihazın günü ve saati */
export function createAds({ getSave, persist, audio, today, play, log = () => {} }) {
  let busy = false;
  const verb = s => (adFree(s) ? 'Anında Al' : 'Reklam İzle'), roll = () => { if (rollAds(getSave(), today())) persist(); };
  /* Ödül, reklam bittiği andaki kayda işlenir: izlerken başka sekmeden kayıt gelmiş olabilir. give(kayıt): ne verdiğini döndürür, veremediyse boş */
  async function earnBy(id, words, give) {
    if (busy) return null; busy = true;
    try {
      if (!await watchAd(getSave(), () => play(words))) { log(`ödüllü ${id}: yarıda kapandı`); toast('Yarıda kapandı, ödül verilmedi.'); return null; }
      roll(); const got = give(getSave()); if (!got) return null; persist(true); log(`ödüllü ${id} verildi`); return got;
    } finally { busy = false; }
  }
  const daily = (s, id) => { const n = adLeft(s, id); return { off: n <= 0, left: `${n} / ${ADS[id].gunde}` }; };
  return {
    /* Zafer kartı: perdenin altınına ek. Bir zaferde bir kez; ikinci basış bir şey vermez. first: bu büyük boss ilk kez mi yenildi */
    victory(paid, n, first) {
      const s = getSave(), gold = boostGold(paid), shard = boostShard(n, first); let used = false; if (!gold) return null; const words = `${tr(gold)} altın${shard ? ` ve ${shard} Kırık` : ''}`;
      return { k: 'zafer', text: `${verb(s)}: Altını +%${ADS.zafer.pay * 100} Artır`, note: `+${words}`, async run() { const got = used ? null : await earnBy('zafer', words, x => { used = true; return claimBoost(x, paid, n, first); }); if (got) audio.play('altin'); return got && { note: `${words} eklendi.` }; } };
    },
    /* Yenilgi kartı: düştüğün bölüme yarım canla dönüş. Kapalı olduğu yerde düğme hiç yoktur. */
    chance(plan, n, rise) {
      const s = getSave(); if (!chanceOpen(s, plan, n)) return null; const life = ADS.sans.can * 100;
      return { k: 'sans', text: `${verb(s)}: %${life} Canla Ayağa Kalk`, note: `Bölüm ${n}'in başından, bu perdede bir kez`, async run() { const got = await earnBy('sans', `%${life} canla ayağa kalkarsın`, x => claimChance(x, plan, n)); if (got) rise(ADS.sans.can); return got && { note: 'Ayağa kalkıyorsun.' }; } };
    },
    aid(then) { roll(); const s = getSave(), words = `${tr(forgeAid(s))} altın`; return { k: 'ocak', text: `${verb(s)}: Ocak Desteği`, note: `+${words}`, ...daily(s, 'ocak'), async run() { const n = await earnBy('ocak', words, claimAid); if (n) { audio.play('altin'); toast(`${tr(n)} altın eklendi.`); then(); } return n; } }; },
    spark(then) { roll(); const s = getSave(), words = `${sparkShards(s)} Kırık`; return { k: 'kivilcim', text: `${verb(s)}: Kırık Kıvılcımı`, note: `+${words}`, ...daily(s, 'kivilcim'), async run() { const n = await earnBy('kivilcim', words, claimSpark); if (n) { audio.play('kritik'); toast(`${n} Kırık eklendi.`); then(); } return n; } }; },
    /* Görevin yanındaki yenileme. Biten görevde ve hakkı bitince yoktur. */
    swap(i, then) {
      roll(); const s = getSave(); if (taskDone(s, i) || adLeft(s, 'gorev') <= 0) return null;
      return { k: `gorev-${i}`, text: `${verb(s)}: Görevi Yenile`, note: '', left: daily(s, 'gorev').left, async run() { const ok = await earnBy('gorev', 'görev başkasıyla değişir', x => claimSwap(x, () => swapTask(x, i))); if (ok) { audio.play('dokun'); toast(`Yeni görev: ${taskText(getSave(), getSave().gunluk.gorev[i]).ad}`); then(); } return ok; } };
    }
  };
}
