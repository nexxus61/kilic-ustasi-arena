# Faz 4A — kaldığım yer (iş bitince `tests/gecici/` tümüyle silinir)

Dal: `claude/loving-gauss-8umk3k` (tabanı main 75ba51b). İstem: `ISTEM.md`. Sahibinin iki değişikliği istemden üstündür:
1. Simgeler SVG değil, ekteki 5 görselin WebP hâlidir. 2. v2'nin karakter ve düşman çizimleri baştan tasarlanır (v1.3.4 kalitesi); istemdeki "savaş çizimine dokunma" yasağı kalktı.
Sonradan istenen: **v2'ye admin test modu** (bölüm ayarla, her özelliği dene). Durumu en alttaki "Test Modu" başlığında.

Değişmez sınırlar: v1.3.4 dosyalarına dokunma • savaş matematiği, DPS, 501+ eğrileri, Faz 3 katsayıları aynı • Türkçe diyalog uydurma, yalnızca paketteki JSON • emoji yok • `v2/` içinde v1 anahtar adları geçmez • 4B'ye kalanlar: sahne zaman çizelgesi, 500/501/750/1000 sinematikleri, 4 kalıcı final ekranı, 500/1000 ses oynatıcısı • PR taslak açılır, birleştirmeyi sahibi yapar • rapor en çok 8 kısa madde.

## BİTTİ
- **Savaş çizimleri:** `view/kit.js, heroes.js, foes.js, chiefs.js`, cephe `figures.js`, `scene.js`, `practice.js` (FRAME, likeness), `wardrobe.js`, `lobby.js`/`workshop.js` (`kitap` takıma bağlayıcıda eklenir, gear.js'e DEĞİL). `tests/v2.cizim.test.mjs` güncel.
- **5 simge:** `v2/assets/emblems/{kor-kirigi,gumus-girdap,tam-tutulma,kirik-yemin,onarilmis-yemin}.webp` (512 px, saydam).
- **Metin paketi:** `v2/data/story/*.json` kaynak; `paket.js` üretilir: `node tests/v2.paket.mjs > v2/data/story/paket.js`.
- **`core/story.js`:** SHARDS (10 kırık; 1, 14, 32, 41. döngünün eşiği mevcut MEMORIES'ten: 650, 700, 850, 900), EMBLEMS, `nameClash` (chooseHero ve cleanStory kullanır), `lobiDurumu = final_<son>`, LOBBIES, `lobbyOf`, `oathState` ('tam'|'kirik'|'onarilmis'), `stranded(save)`, `hearLine`, yeni kayıt alanları `sohbet {duyulan, kalan}` ve `yalnizUlti`; ENDINGS giysi adları pakettekilerle değişti. SCHEMA 10 kaldı.
- **`core/save.js` clearRoom:** `sohbet.kalan` azalır. **`fighter-kits.js` oathOf:** 4. parametre `'onarilmis'`.
- **`js/lines.js`:** bütün metinlerin tek kapısı: fill, PROLOGUE, CHOICE, heroCards, clashText, RESET, LOOPS, lobbyText, LOBBY_LIST, banterPool, speak(save, an), wakeText, whisperOf(save, sistem), BANNER_AT, bossLine(save, n, 'entry'|'defeat'), oathText(save, ulti), shardsOf, replaysOf, sealShelf. Node'da elle denendi, birim testi yok.
- **`view/portraits.js`** (Alaz ve Sera önden, 200 birim; kol: sargi|kilic|serbest|kirik) ve **`view/sanctuary.js`** (6 sığınak hâli; `createSanctuary(canvas)` → draw, head, release). Ekran görüntüsünde altı hâl güzel. HENÜZ OYUNA BAĞLI DEĞİL.

## KALAN (bu sırayla)
0. Sığınakta küçük rötuş: örs oyuncunun arkasında kalıyor (örs x=72, SPOT=112), örsteki kılıcın kabzası ocağın ağzına taşıyor; ikisini ayır. Infaz'da çöken duvarın kenarı daha belirgin olabilir.
1. `shell/emblem.js`: `emblem(id, class)` → `<img src="./assets/emblems/ID.webp" alt="">`, tuval için `emblemArt(id)` → Image. Seçim, sığınak, ulti rozeti, showTale (`seal()` yerine), Faz 4B aynı yerden.
2. `practice.js`: `runSanctuary(canvas, quality, look, {inset})` döngüsü (menuFps; azaltılmış harekette durağan). `practice.js`'in FIGHTER_KITS importunu kaldır (likeness'te `kitOf(undefined, null)` + `kahraman`): test 153'ü düşüren odur.
3. `shell/home-screen.js`/`lobby.js`: runHall yerine sığınak; logo küçülsün (dikeyde figüre yer açılsın); konuşma balonu DOM (textContent, dokununca ilerler, süreyle kapanır, konuşanın başının üstünde, `head()` verir); başlıkta "Kayıp Döngüler" düğmesi (yeni ikon). On kapılı ızgara bozulmasın.
   Balon anı: `moment` değişkeni; Demirci'de yükseltme yapılınca 'demirci', kostüm giyilince 'kostum', yol yenilgisinde 'yenilgi', Ayna sonucunda 'ayna'. `open()` bunu `speak(save, moment)`'e verir, sahne oynuyorsa sahneden sonra; sonra persist.
4. Açılış: `scene-screen.js`'te siyah ekran (#000) + PROLOGUE + iki kart (heroCards, bakeFigure görüntüsü, simge) + ad alanı + çakışma hatası; `scenes.js` choose/gate buna geçer. Kahraman yoksa `lobby.open` menü yerine açılışı gösterir. `main.js`: `stranded(save)` ise `store.setAside()` + `resetSave`. `sahneler.js` 'acilis-gec' satırı ve testteki 'gec' beklentisi kalkar.
5. Ayarlar: düğme RESET.settingsButton, iki kez `ask` (step1, step2). `main.js` restart.
6. Boss bandı: `fight-screen.js` `banner({ad,text,ms})` (pointer-events none, üstte); `fight.js` 'oda' ve 'temiz'de; yenilgi sözü okunsun diye sonuç kartı ~2,6 sn bekler; savaş durmaz.
7. Fısıltı: `ui.js` `murmur(text)` sayfa başlığının altına ince satır. demirci→Demirci, kostum→Kostümler, run→Rünler, tilsim/ulti→Tılsım ve Ulti sekmeleri, ayna→Ayna, kirik_kaynak→Ayna sonuç kartı (Kırık kazanınca), gunluk_gorev→Görevler, ustalik→Ustalık, altin_ekonomi→Vitrin, perde_yol→Bölümler, siginak_yenilgi→yol yenilgi kartı. 501+ yenilgide ayrıca `wakeText` (`scenes.js` fallen()).
8. Yemin ulti giydirmesi: Ulti sekmesinde ve HUD düğmesinde oathText + simge; ulti basılınca kısa başlık. Kırık Yemin'in İLK ultisinde hiçbir bildirim yok (`hikaye.yalnizUlti` o an true olur). Ortak gölgesi `scene.js`'te `person` + `lookOf(es)` yarı saydam, yalnız görüntü (`golge` '' ise hiç).
9. Kayıp Döngüler penceresi (iki sekme, shardsOf/replaysOf; `scenes.js` `replay(id, {isReplay:true})` kayda yazmaz). Vitrin'de Son Mühür rafı (`sealShelf`; null iken tamamen gizli); lobideki 'muhur' kapısı yalnızca seçim beklerken kalır, `showEndings` gider.
10. Motor Odası'na "Hikâye Önizleme" sekmesi (previewStory, storyOf): 6 lobi, 5 simge, karakter seçimi, 10 anı, 17 boss bandı, balon evreleri.
11. Testler ve belgeler (aşağı), `V2_VERSION` 2.12.0 → 2.13.0, `tests/v2.duman.mjs` yeni açılışa göre (webp MIME), tarayıcı doğrulaması (temiz başlangıç → çakışma → kilit → yenileyince sormaz; 6 lobi; 17 bant; çift onaylı sıfırlama; 320×568, 390×844, 844×390, 1280×800; 0 konsol hatası), `tests/gecici/` silinir, taslak PR + izleme.

## Checkpoint anında düşen 8 test (445'te 437 geçti)
153 hikâyeyi okuyan dosya listesi (practice.js importu) • 154 data/story'de yalnız .js bekliyor: json + paket.js'e izin ver • 160 STORY.md: `sohbet`, `yalnizUlti`, `lobiDurumu` final_*, yeni giysi adları, SHARDS, simgeler yazılmalı • 167 katman denetimi: nedenine bak (büyük olasılıkla lines.js'in data/story importu veya `document` kullanan yeni view dosyaları) • 206 `node tests/v2.source.mjs > v2/js/atlas/calls.js` • 207 `atlas/functions.js`'e her yeni işlev için bir cümle, silinen figures.* satırları kalkar, yeni dosyaların kaydı eklenir • 208 düğme sırası (206/207'den sonra bak) • 407 vitrin testi: core'da "vitrin|showcase|.style" sözü geçiyor (story.js'teki "Vitrin" yorumu) → yorumu değiştir.
ARCHITECTURE.md:295 figures.js'ten söz eder; dosya listesi ve yeni dosyalar güncellenecek.

## Araçlar
`python3 -m http.server 8777 --bind 127.0.0.1 --directory /` → `tests/gecici/*.html` (yollar `/home/user/kilic-ustasi-arena/...`). `shot.cjs url out.png w h`. `game.mjs`: `open(save,{w,h})`, `make(bolum, kahraman, düzenle)`; Supabase'i taklit eder. Paralel çalıştır: `node --test` parametresiz, kökten.

## Test Modu (YAPILDI, sahibinin sonradan istediği)
Yer: v2 → Ayarlar → "Test Modu" kartı (v2'yi zaten yalnızca admin açabilir, ek yetki denetimi yok). Dosyalar: `core/testbed.js` (`testSave(save, {bolum, kahraman, tam, son})`), `main.js` (`real`/`trial`, startTest, endTest, testPanel; `persist` açıkken yazmaz), `settings.js` (`test` alanı), `shell/side-screens.js` (`testCard`), `menu.css` `.trial-row`.
Denendi (`node tests/gecici/test-modu.mjs`, 390×844 ve 320×568): 777. bölüm Sera ile açılıyor, final seçiliyor, çıkışta ve sayfa yenilenince gerçek kayıt bayt bayt aynı, 0 konsol hatası.
Kalan: `tests/v2.anlati.test.mjs`'e birim testi; atlas/functions.js'e testSave, testCard, startTest, endTest, testPanel; ARCHITECTURE.md'ye satır; `testbed.js` hikâyeyi okuduğu için test 153'ün listesine ve main.js de (ENDINGS, HEROES importu) aynı listeye girer.
İsteğe bağlı ek: tek dokunuşla Ayna Düellosu veya belirli bir bossu açmak (şimdilik bölüm numarasıyla).

## Birleştirme
Sahibine önerim: iş bitmeden birleştirme (main'in testleri kırmızı olur). Birleştirdiyse sorun değil: `git fetch origin main && git checkout -B claude/loving-gauss-8umk3k origin/main` ile aynı adla devam et, yeni taslak PR aç.
Taslak PR açıldı; kota bitmesin diye izlemeye abone OLUNMADI. Devam edince `subscribe_pr_activity` çağır.

## Devam ederken ilk adım
Bu dosyayı ve `ISTEM.md`'yi oku → `git status`, `git log -3` → KALAN 0'dan başla. Çizimlere yeniden başlama, onlar bitti.
