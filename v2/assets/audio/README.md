# Özel müzikler

Oyunun bütün sesi Web Audio ile üretilir (`js/shell/audio.js`). Bu klasöre yalnızca iki ana özel, sıkıştırılmış müzik girer; başka ses dosyası eklenmez.

| Dosya | Çaldığı an | Dilim | En çok |
|---|---|---|---|
| `ihanet-500.mp3` | 500. bölümün son darbesinden sahnenin sonuna | Dilim 4 | 200 KB |
| `final-1000.mp3` | 1000. bölüme girişten karar anına; karar ekranında susar | Dilim 5 | 200 KB |

- Ad ve an `js/core/story.js` → `MUSIC` tablosundandır. Dosya adını, türünü ve boyunu `tests/v2.hikaye.test.mjs` denetler.
- **MP3 zorunludur:** eski Safari sürümleri OGG açmaz. OGG eşi istenirse aynı adla (`.ogg`) gelir; MP3 onsuz da çalmalıdır.
- **Yükleme.** `index.html`'deki CSP'de `media-src` yoktur: `<audio>` ile çalınmaz. Dosya `fetch` ile alınıp `decodeAudioData` ile açılır ve `audio.js`'in kazanç zincirine
  bağlanır; ses ayarı, sınırlayıcı ve arka planda susma böylece kendiliğinden işler. `fetch` bugün yalnızca kapıya izinlidir, o dilimde `tests/v2.isolation.test.mjs` da güncellenir.
- **Çevrimdışı.** `sw.js` bir kez inen dosyayı saklar. Sahnenin müziği önceden (500 ve 1000'in perdesine girince) indirilir; inmezse sahne sessiz oynar, beklemez.
- **Hak.** Yalnızca kullanım hakkı oyunun sahibinde olan müzik girer; kaynağı ve lisansı bu dosyaya yazılır.
