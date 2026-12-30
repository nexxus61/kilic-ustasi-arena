/* ipuclari.js — On iki sisteme gömülü ipuçları (biçimi: sema.js → POOLS.ipuclari). satir: ekranda görünecek sözler; Dilim 3 ve 4'te dolar.
 * alan: ipucunun izlediği kayıt alanı • olcu: eşiğin birimi. 'bolum' girilen bölüm, 'seviye' en yüksek Demirci seviyesi, 'puan' harcanan Ustalık puanı, 'kademe' geçilen Ayna kademesi */
export const IPUCLARI = [
  { id: 'yenilgi', ad: 'Perdeler ve yenilgi', alan: 'kosu', olcu: 'bolum', esik: 150, ipucu: '150 ve 300\'ün bossları ölürken fısıldar.', satir: ['Yine mi geldi? Sığınaktaki o ses seni kaçıncı kez geri çekti?'] },
  { id: 'demirci', ad: 'Demirci', alan: 'demirci', olcu: 'seviye', esik: 10, ipucu: 'Kılıç yükseldikçe kabzada Sevgili\'nin simgesi parlar.', satir: [] },
  { id: 'ayna', ad: 'Ayna Düellosu', alan: 'ayna', olcu: 'kademe', esik: 4, ipucu: 'Gölgen bazen kılıcını Sevgili\'nin duruşuyla tutar.', satir: [] },
  { id: 'tilsim', ad: 'Tılsımlar', alan: 'tilsim', olcu: 'bolum', esik: 300, ipucu: 'Açıklamalar soğur, "bedel" sözü belirir.', satir: [] },
  { id: 'run', ad: 'Rünler', alan: 'runler', olcu: 'puan', esik: 10, ipucu: 'Yazılar çözülür: "Özgürlük" değil, "Kanla Mührü Kır".', satir: [] },
  { id: 'kostum', ad: 'Kostümler', alan: 'kostum', olcu: 'bolum', esik: 350, ipucu: 'Bir kostümün astarında kendi el yazınla bir not vardır.', satir: ['Sargının altında kırık yoktu. Neden yalan söyledin?'] },
  { id: 'ustalik', ad: 'Ustalık', alan: 'ustalik', olcu: 'puan', esik: 6, ipucu: 'Başlıklar "Hatırlanan Refleks" tonuna döner.', satir: [] },
  { id: 'ulti', ad: 'Ulti', alan: 'ulti', olcu: 'bolum', esik: 400, ipucu: 'Birleşen simgede kızıl bir çatlak yanar.', satir: [] },
  { id: 'gunluk', ad: 'Günlük Görevler', alan: 'gunluk', olcu: 'bolum', esik: 501, ipucu: 'Sıcak notlar kesilir, yerini Takip İzleri alır.', satir: [] },
  { id: 'vitrin', ad: 'Vitrin', alan: 'vitrin', olcu: 'bolum', esik: 501, ipucu: 'Eski açıklamaların üstü çizilir, gerçek anılar yazılır.', satir: [] },
  { id: 'boss', ad: 'Rakipler ve bosslar', alan: 'enBolum', olcu: 'bolum', esik: 50, ipucu: 'Her 50. bölümün bossu gerçeği tek satırla sızdırır.', satir: [] },
  { id: 'tuzak', ad: 'Tuzaklar', alan: 'enBolum', olcu: 'bolum', esik: 501, ipucu: 'Tuzaklarda Sevgili\'nin simgesinin izleri görünür.', satir: [] }
];
