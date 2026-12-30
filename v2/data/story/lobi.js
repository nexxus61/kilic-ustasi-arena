/* lobi.js — Sığınakta animasyonsuz atışmalar (biçimi: sema.js → POOLS.lobi). 'yenilgi' anı yenilgi kartında okunur ve her evrede vardır; ötekiler Dilim 3'te dolar. */
export const LOBI = [
  { id: 'kostum-1', evre: 1, an: 'kostum', satir: [
    ['sevgili', 'Zırh yakışmış... ama itiraf edeyim, sığınakta zırhsız hâlini daha çok seviyorum.'],
    ['sen', 'Kılıcı bırakıp burada kalayım o zaman.'],
    ['sevgili', 'Sakın ha. Önce şu kapıyı aç, sonrasını konuşuruz.']
  ] },
  { id: 'yenilgi-1', evre: 1, an: 'yenilgi', satir: [['sevgili', 'Yakaladım seni. Otur, soluklan. O oda bir yere kaçmıyor.']] },
  { id: 'yenilgi-2', evre: 2, an: 'yenilgi', satir: [['sevgili', 'Yine aynı... yani, yine çok yaklaştın. Kalk, sevgilim.']] },
  { id: 'yenilgi-3', evre: 3, an: 'yenilgi', satir: [['sevgili', 'Bu kez biraz daha uzun kal. Kapı bekleyebilir.']] },
  { id: 'omuz', evre: 2, an: 'donus', satir: [['sevgili', 'Sol omzunu yine açık bırakıyorsun. On ikinci— yani, aynada izledim. Dikkat et, sevgilim.']] },
  { id: 'soz-ver', evre: 3, an: 'ocak', satir: [
    ['sevgili', 'Söz ver... benden nefret etsen bile nefes almaya devam edeceksin.'],
    ['sen', 'Senden niye nefret edeyim ki?']
  ] },
  { id: 'soguk-tas', evre: 4, an: 'yenilgi', satir: [['anlatici', 'Boş sığınağın soğuk taşında, kül öksürerek uyanırsın. Kırık mühür, hesap kapanmadan ölmene izin vermez.']] }
];
