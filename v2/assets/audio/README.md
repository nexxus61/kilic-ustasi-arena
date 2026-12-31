# Özel müzikler

Oyunun bütün sesi Web Audio ile üretilir (`js/shell/audio.js`, sahne efektleri `js/shell/scene-sfx.js`). Bu klasöre yalnızca iki ana özel, sıkıştırılmış müzik girer; başka ses dosyası eklenmez.
**Dosyayı buraya koymak yeter:** oyun onu kendisi bulur, kod değişmez. Dosya yoksa sahneler müziksiz, ama sesli ve aynı sürede oynar.

| Dosya adı | Çaldığı an |
|---|---|
| `stage500_betrayal` | 500'ün ihanet sahnesi: ortak kapıya girerken başlar, eşikte söner |
| `stage1000_throne` | 1000. oda: girişten karar anına. İkinci yüzde yükselir, kararda alçalır. Yeniden oynanan Taht düellosunda da çalar |

- **Tür.** `.ogg`, `.mp3` ve `.webm` bu sırayla denenir; açılamayan tür atlanır. Eski iPhone'lar OGG ve WebM açmaz: tek dosya konacaksa **MP3** konur.
- **Boy.** En çok 2 MB; döngüyle çalar, başı ve sonu birleşmelidir. Ad ve boy `js/core/story.js` → `MUSIC` tablosundan, denenen türler `data/story/scenes.json`'dan gelir; `tests/v2.hikaye.test.mjs` denetler.
- **Yükleme.** `js/shell/music.js` dosyayı indirir, `audio.js` açıp kendi kazanç zincirine bağlar: ses ayarı, sınırlayıcı ve arka planda susma kendiliğinden işler. CSP'de `media-src` yoktur, `<audio>` kullanılmaz.
- **Beklemez.** Parça, odasına yaklaşınca önceden iner. İnmemişse, çevrimdışıysa veya ses kapalıysa sahne onsuz akar; hiçbir hata oyuncuya ulaşmaz. Olmayan dosyayı `sw.js` boş yanıtla (204) karşılar, konsola 404 düşmez.
- **Hak.** Yalnızca kullanım hakkı oyunun sahibinde olan müzik girer; kaynağı ve lisansı bu dosyaya yazılır.
