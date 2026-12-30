/* sahneler.js — Sahne Yönetmeni'nin konuşmaları (biçimi: sema.js → POOLS.sahneler). Aynı sahnenin satırları yazıldığı sırayla oynar.
 * an: kendiliğinden oynamaz, o anda sorulur: gec (seçimi kaçıran eski kayıt) • kacis (750 zaferi) • final kimlikleri (seçimden sonra) */
export const SAHNELER = [
  { id: 'acilis-cagri', sahne: 'acilis', satir: [
    ['anlatici', 'Çember\'in dibinde iki kişisiniz. Üstünüzde bin oda, en tepede bir Taht var.'],
    ['anlatici', 'Yemin Kılıcı\'nı biriniz taşıyacak. Öteki sığınakta ocağı yakacak ve dönüşünü bekleyecek.']
  ] },
  { id: 'acilis-gec', sahne: 'acilis', an: 'gec', satir: [
    ['anlatici', '750\'yi adını söylemeden geçtin. Orada karşına çıkan yüzü örtülüydü.'],
    ['anlatici', 'Şimdi seçtiğin sensin. O gün örtünün altındaki, seçmediğindi.']
  ] },
  { id: 'ihanet-kapi', sahne: 'ihanet500', satir: [
    ['anlatici', 'Büyük Kapı aralanır. Çember Anahtarı taşların üstüne düşer.'],
    ['anlatici', '{sevgili} güneyden, ağır adımlarla gelir. Kolundaki sargı yere düşer. Altında kırık yoktur.'],
    ['sen', 'Kolun... Neden yalan söyledin?']
  ] },
  { id: 'ihanet-itiraf', sahne: 'ihanet500', satir: [
    ['sevgili', 'Kırk altı kez... kırk altı kez burada kollarımda öldün.'],
    ['sevgili', 'Her seferinde Çember bizi başa sardı, senin hafızanı sildi, bana ise her çığlığını izlettirdi.'],
    ['sevgili', 'Çıkış yok, sevgilim. Bu laneti bitirmenin tek yolu 1000\'deki Taht... ve 500. Kapı yalnızca en sevdiğinin kanıyla açılıyor.']
  ] },
  { id: 'ihanet-darbe', sahne: 'ihanet500', satir: [
    ['anlatici', 'Hançer sessizce iner. Yemin Kılıcı elinden alınır, mühür ikiye yarılır.'],
    ['sevgili', 'Çukura geri dön. Beni bir kez daha unut — bu cehenneme tek başıma ineceğim.']
  ] },
  { id: 'ihanet-dusus', sahne: 'ihanet500', satir: [['anlatici', 'Düşersin. Taş soğuktur. Yanında bir Obsidyen Kılıç Kırığı durur... ve bu kez hiçbir şeyi unutmadın.']] },
  { id: 'lobi-bos', sahne: 'lobi501', satir: [
    ['anlatici', 'Bir an için ocak hâlâ yanıyor gibidir. Sonra ateş söner.'],
    ['anlatici', '{sevgili} yoktur. Yerinde kanlı bir sargı, duvarda küle dönmüş notlar kalmıştır.'],
    ['sen', 'Kırk yedinci kez geliyorum. Bu kez hatırlayarak.']
  ] },
  { id: 'yuzlesme-giris', sahne: 'yuzlesme750', satir: [
    ['anlatici', 'Kızıl ayın altında, yüzü örtülü biri seni bekler. Elindeki, senin kılıcındır.'],
    ['sen', 'O duruşu tanıyorum. Örtüyü çıkar, {sevgili}.'],
    ['sevgili', 'Yürümeyi bırakmalıydın. Seni bir kez daha durdurabilirim.']
  ] },
  { id: 'yuzlesme-kacis', sahne: 'yuzlesme750', an: 'kacis', satir: [['sevgili', 'Ölmeliydin... en azından çukurda güvende olacaktın!']] },
  { id: 'final-karar', sahne: 'final1000', satir: [
    ['anlatici', 'Taç yere düşer. {sevgili} Taht\'ın önünde diz çöker, Yemin Kılıcı ayaklarının dibindedir.'],
    ['sevgili', 'Seni kurtarmak için nefretini göze aldım... sonra Taht beni de yuttu.'],
    ['sevgili', 'Bütün anıların geri döndü, değil mi? Öyleyse kararı sen ver, sevgilim. Bitir — ya da neyi hak ediyorsam onu yap.']
  ] },
  { id: 'son-affet', sahne: 'final1000', an: 'affet', satir: [['anlatici', 'Elini uzatırsın. Taht çatlar, Çember ilk kez ileri döner. Kırk sekizinci şafak ikinizi de aynı ocağın başında bulur.']] },
  { id: 'son-infaz', sahne: 'final1000', an: 'infaz', satir: [['anlatici', 'Kılıç bir kez iner. Yemin ödenir, Taht susar. Taç senindir ve salonda senden başka kimse kalmamıştır.']] },
  { id: 'son-muhurle', sahne: 'final1000', an: 'muhurle', satir: [['anlatici', 'Mührü bu kez onun üstüne kapatırsın. Kırk altı döngüyü hatırlama sırası ona geçer; kapının başında sen durursun.']] },
  { id: 'son-reddet', sahne: 'final1000', an: 'reddet', satir: [['anlatici', 'Kılıcı da tacı da yere bırakırsın. Mühür kırılır, Çember durur. Dışarıda, ikinizin de borçlu olmadığı bir yol vardır.']] }
];
