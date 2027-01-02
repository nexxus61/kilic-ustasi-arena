/* ============================================================================
 * ads-room.js — Ödüllü düğmelerin aklı: kuralı core/ads.js'ten okur, reklamı gösterir, ödülü kayda işler. Hiçbir şeyi kendiliğinden açmaz:
 * her reklam bir düğmenin run'ından başlar. Reklam ağı dışarıdan gelen play işlevidir (main.js).
 * ==========================================================================*/
import { ADS, adFree, adLeft, boostGold, boostShard, chainNext, chainPrizes, chanceOpen, claimAid, claimBoost, claimChain, claimChance, claimSpark, claimSwap, forgeAid, rollAds, sparkShards, watchAd } from './core/ads.js';
import { swapTask, taskDone, taskText } from './core/daily.js';
import { toast } from './shell/ui.js';
import { locale, txt } from './core/i18n.js';

const tr = n => n.toLocaleString(locale());

/* play(ödülün sözü): reklamı gösterir, sonuna kadar izlendiyse true • today(): cihazın günü ve saati */
export function createAds({ getSave, persist, audio, today, play, log = () => {} }) {
  let busy = false;
  const verb = s => (adFree(s) ? txt('adsRoom.createAds.verb') : txt('adsRoom.createAds.verb.2')), roll = () => { if (rollAds(getSave(), today())) persist(); };
  /* Ödül, reklam bittiği andaki kayda işlenir: izlerken başka sekmeden kayıt gelmiş olabilir. give(kayıt): ne verdiğini döndürür, veremediyse boş */
  async function earnBy(id, words, give) {
    if (busy) return null; busy = true;
    try {
      if (!await watchAd(getSave(), () => play(words))) { log(txt('adsRoom.createAds.earnBy', { id })); toast(txt('adsRoom.createAds.earnBy.2')); return null; }
      roll(); const got = give(getSave()); if (!got) return null; persist(true); log(txt('adsRoom.createAds.earnBy.3', { id })); return got;
    } finally { busy = false; }
  }
  const daily = (s, id) => { const n = adLeft(s, id); return { off: n <= 0, left: `${n} / ${ADS[id].gunde}` }; };
  return {
    roll,
    /* Zafer kartı: perdenin altınına ek. Bir zaferde bir kez; ikinci basış bir şey vermez. first: bu büyük boss ilk kez mi yenildi */
    victory(paid, n, first) {
      const s = getSave(), gold = boostGold(paid), shard = boostShard(n, first); let used = false; if (!gold) return null; const words = txt('adsRoom.createAds.victory.words', { a: tr(gold), b: shard ? txt('adsRoom.createAds.victory.words.2', { shard }) : '' });
      return { k: 'zafer', text: txt('adsRoom.createAds.victory.text', { a: verb(s), b: ADS.zafer.pay * 100 }), note: `+${words}`, async run() { const got = used ? null : await earnBy('zafer', words, x => { used = true; return claimBoost(x, paid, n, first); }); if (got) audio.play('altin'); return got && { note: txt('adsRoom.victory.run.note', { words }) }; } };
    },
    /* Yenilgi kartı: düştüğün yerden yarım canla kalkış. Kapalı olduğu yerde düğme hiç yoktur. rise(can payı, dokunulmaz sn) */
    chance(plan, n, rise) {
      const s = getSave(); if (!chanceOpen(s, plan, n)) return null; const life = ADS.sans.can * 100, safe = ADS.sans.sure;
      return { k: 'sans', text: txt('adsRoom.createAds.chance.text', { a: verb(s) }), note: txt('adsRoom.createAds.chance.note', { n, life, c: tr(safe) }), async run() { const got = await earnBy('sans', txt('adsRoom.chance.run.got', { life }), x => claimChance(x, plan, n)); if (got) rise(ADS.sans.can, safe); return got && { note: txt('adsRoom.chance.run.note') }; } };
    },
    aid(then) { roll(); const s = getSave(), words = txt('adsRoom.createAds.aid.words', { a: tr(forgeAid(s)) }); return { k: 'ocak', text: txt('adsRoom.createAds.aid.text', { a: verb(s) }), note: `+${words}`, ...daily(s, 'ocak'), async run() { const n = await earnBy('ocak', words, claimAid); if (n) { audio.play('altin'); toast(txt('adsRoom.createAds.aid.run', { a: tr(n) })); then(); } return n; } }; },
    spark(then) { roll(); const s = getSave(), words = txt('adsRoom.createAds.spark.words', { a: sparkShards(s) }); return { k: 'kivilcim', text: txt('adsRoom.createAds.spark.text', { a: verb(s) }), note: `+${words}`, ...daily(s, 'kivilcim'), async run() { const n = await earnBy('kivilcim', words, claimSpark); if (n) { audio.play('kritik'); toast(txt('adsRoom.createAds.spark.run', { n })); then(); } return n; } }; },
    /* Mağaza'nın günlük zinciri: her basış bir adım; yarım kalan, aynı gün kaldığı adımdan sürer. steps: her adımın ödülü ve hâli ('al', 'sira', '') */
    chain(id, then) {
      roll(); const s = getSave(), { gunde, durak } = ADS[id], left = adLeft(s, id), at = gunde - left, gold = id === 'altinZinciri', words = txt(gold ? 'adsRoom.createAds.aid.words' : 'adsRoom.createAds.spark.words', { a: tr(chainNext(s, id)) });
      return {
        k: id, para: gold ? 'altin' : 'kirik', ad: ADS[id].ad, at, of: gunde, steps: chainPrizes(s, id).map((n, i) => ({ no: i + 1, kac: tr(n), big: durak.includes(i + 1), is: i < at ? 'al' : i === at ? 'sira' : '' })), off: !left,
        text: !left ? txt('adsRoom.createAds.chain.text') : adFree(s) ? txt('adsRoom.createAds.chain.text.2') : txt('adsRoom.createAds.chain.text.3', { a: verb(s), b: at + 1 }), note: left ? `+${words}` : txt('purse.yarin'),
        async run() { const n = await earnBy(id, words, x => claimChain(x, id)); if (n) { audio.play(gold ? 'altin' : 'kritik'); toast(txt(gold ? 'adsRoom.createAds.aid.run' : 'adsRoom.createAds.spark.run', { a: tr(n), n })); then(); } return n; }
      };
    },
    /* Görevin yanındaki yenileme. Biten görevde ve hakkı bitince yoktur. */
    swap(i, then) {
      roll(); const s = getSave(); if (taskDone(s, i) || adLeft(s, 'gorev') <= 0) return null;
      return { k: `gorev-${i}`, text: txt('adsRoom.createAds.swap.text', { a: verb(s) }), note: '', left: daily(s, 'gorev').left, async run() { const ok = await earnBy('gorev', txt('adsRoom.swap.run.ok'), x => claimSwap(x, () => swapTask(x, i))); if (ok) { audio.play('dokun'); toast(txt('adsRoom.createAds.swap.run', { a: taskText(getSave(), getSave().gunluk.gorev[i]).ad })); then(); } return ok; } };
    }
  };
}
