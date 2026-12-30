# Motor Odası — kaldığım yer (geçici klasör)

**Bu klasör `main`'e girmez.** Birleştirme onayı istenmeden önce `git rm -r .devam` ile silinir. Kullanıcının isteğiyle, kota bitince iş
kaybolmasın diye eklendi. Yollar `/home/user/…` ve eski çalışma klasörüne göredir; kullanmadan önce klasörü yeni çalışma klasörüne kopyala
(`atlas/`, `e2e/`, `oyna/` yan yana kalmalı) ve betiklerdeki `/tmp/claude-0/…/scratchpad` yollarını değiştir.

## İstek (kullanıcının sözleri)
1. "test sürümüne girince oyun ekranı gelsin şuanki gibi ama test modunun içindeki ayarlardan şu moda geçebilsin: v2 sürümünü oynamaktan ziyade
   tüm v2 fonksiyonları admine açıklayan, nelerin nelere bağlı olduğunu, tüm matematik fonksiyonlarını, hangi butonun hangi fonksiyona bağlı olduğu,
   zorluğunun nelere bağlı olduğu. (Düz metin veya rapor gibi değil. Oyun arayüzü gibi gösterilsin tüm özellikler)."
2. "En son olarak da birleştirmek için benim onayıma vereceğin dalı çok ayrıntılı olarak baştan sona incele. Hata bulursan düzelt."
3. "VE EN ÖNEMLİSİ ANA OYUN(V1.3.4) E HİÇBİR ŞEKİLDE MÜDAHALE EDİLMEDİĞİNE EMİN OL"

Birleştirmeyi kullanıcı onaylar; kendiliğinden birleştirme yok. Denge sayıları değişmez, yeni oyun özelliği eklenmez.

## Durum
- Dal `claude/pensive-newton-90i1ds`, PR #17 (taslak, `main`'e). `main` = `92f4657`. Motor Odası kodu `a4e1211`'de.
- `node --test`: 129 / 129 geçti (`a4e1211`). `git diff origin/main...HEAD -- . ':!v2' ':!tests'` boştu (bu klasör eklenmeden önce).

### Biten
- Oda: Ayarlar → "Motor Odasına Geç". Beş bölüm: Bağlar (harita, bir adım, olaylar), Düğmeler (10 ekran, 67 düğme), Zorluk (dağ, 8 ayar yarışı,
  terazi), Hesaplar (24 hesap; 25 değil), İşlevler (450 işlev, arama, işlev kartı).
- Dosyalar: `v2/js/atlas-room.js`, `v2/js/atlas-scenes.js`, `v2/js/atlas/{lab,machines,systems,buttons,difficulty,functions,calls}.js`,
  `v2/js/shell/atlas-{screen,parts,views,lab}.js`, `v2/js/view/reactions.js`, `v2/css/atlas.css`, `tests/v2.source.mjs`, `tests/v2.motor.test.mjs`.
  Değişenler: `main.js` (openAtlas, openSettingsPage), `lobby.js` (visit'e `up`), `practice.js` (runScene, calm), `fight.js` ve `scene.js` (reactions),
  `road.js` (CURVES) ve `forge.js` (PRICE): yalnızca ad verildi, davranış aynı (`atlas/ozet.mjs` özeti `6cf749db…1705a3fa`).
- Tarayıcıda bakıldı, konsol temiz: tel 390×844, dar 320×568, yat 844×390, tab 820×1180, masa 1280×800. 24 hesap ve 10 düğme ekranı tek tek fotoğraflandı.
- Bu turda bulunup düzeltilenler: `SHOW` tanımlanmadan kullanılıyordu (oda hiç açılmıyordu); baskı grafiğinin etiketi 100 kat büyüktü; zaman ve kaçınma
  şeritleri yarım doluyordu (flexGrow toplamı 1'in altındaydı); 34. bölümde boss sersemlemesi motordan bir savuruş farklıydı (`drain`, `x > 0`);
  soru ile cevap uyuşmayan hesaplara `cevap` alanı eklendi; "Savaşa Başla" örneği 4 → 4 gösteriyordu; dar telefonda olay sahnesi kayınca kayboluyordu.

### Tarayıcıda henüz görülmeyen son değişiklikler
`drain` düzeltmesi ve `main.js`'teki "sayfayı yenile" uyarısı (bazı tarayıcılar inmeyen modülü yeniden denemez). Birim testlerinden geçti.

## Sıradaki işler (bu sırayla)
1. **Odanın davranış denemesi** (`e2e/od.cjs` yazılacak, daha başlanmadı): v2 hep oyun ekranıyla açılır, odadayken yenileyince de; oda boyunca
   `localStorage` ve `kua2_db` bayt bayt aynı; Esc ve tarayıcı geri tuşu kart → Ayarlar → menü; "Oyuna Dön"; sürgü ve grafik sürükleme (dokunma, fare, ok tuşu);
   arama; kartta gezinme ve "Oyunda yeri" atlamaları; bölüm değişince sahnelerin durması (boşta kare isteği kalmamalı); hızlı bölüm değiştirme; ekran döndürme;
   boş, orta ve bitmiş kayıt; ses kapalı; azaltılmış hareket; internet yokken açılamama uyarısı; CSP hatası sıfır; yatdar 568×320, tabyat ve 1920×1080.
2. **Eski denemeleri yeniden çalıştır**: `n1`–`n7`, `sig`, `g` (oda eklendikten sonra hiç çalışmadı). En çok 3 betik yan yana.
3. **Belgeler**: `v2/ARCHITECTURE.md`'ye Motor Odası bölümü, dosya tablosu ve `js/atlas/` katman kuralı; `v2/js/shell/config.js` → `V2_VERSION` `2.4.0` → `2.5.0`.
   `v2/sw.js` değişmez: önce ağa bakar, dosya listesi tutmaz. `atlas` dışındaki bir işlev değişirse `node tests/v2.source.mjs > v2/js/atlas/calls.js`
   ve yeni işlev için `functions.js`'e bir cümle (testler yakalar).
4. **Dalın baştan sona incelenmesi** (`origin/main...HEAD`). Okunup hata bulunmayanlar: core, lobby, fight, practice, workshop, store, traces, gate, back, sw.js,
   main.js. Okunmayanlar: `figures.js`, `arena.js`, `warnings.js`, `camera.js`, `screens.js`, css dosyaları, testler, `ARCHITECTURE.md`, atlas dosyalarının son hâli.
   `functions.js`'teki `arena.shade` cümlesi doğrulanacak.
5. **v1.3.4 kanıtı**: v2 ve `tests/v2.*` dışında sıfır fark; v2 yalnızca `kua2_*`, `kua2_db`, `kua2-cache-*` yazar; v1 oturum anahtarı yalnızca okunur; tarayıcıda
   v1 → v2 → Motor Odası → v1: v1 kaydı bayt bayt aynı, service worker'ı ve önbelleği yerinde, çevrimdışı açılıyor; v1 testleri geçiyor.
6. **Deneme sayfası** ("Kılıç Ustası: Arena v2" adlı artifact, 45 dosya): `oyna/kopya.sh`'ye `js/atlas/`, `atlas-room.js`, `atlas-scenes.js`, `shell/atlas-*.js`,
   `view/reactions.js`, `css/atlas.css`; `oyna/index.html`'e css bağlantısı; `oyna/js/oyna.js`'e `actions.atlas` (main.js'teki `openAtlas` gibi). `o3` ile dene,
   sonra `list_files` ve güncel `base_version` ile `publish_files`.
7. **Bitiş**: `.devam` klasörünü sil, commit + push, PR #17 başlık ve metnini yenile (`pr.md` eski metindir; taslak kalır), kullanıcıya kısa Türkçe özet ve
   en sonda ayrı paragrafta birleştirme onayı sorusu. Söylenecekler: gerçek telefonda denenmedi, müzik yok, sitedeki v2'ye yalnızca admin girer.

## Araçlar
- `atlas/`: `mak` hesaplar–motor, `bag` bağlar, `dug` düğme zincirleri, `dene` önce/sonra örnekleri, `zor` zorluk, `kitap` işlev cümleleri, `ozet` motor özeti,
  `karsilastir` ağ–acorn. Çoğunun kalıcı hâli `tests/v2.motor.test.mjs`'te.
- `e2e/`: `ortak` + `yeni` yardımcılar (Supabase taklit edilir), `oda.cjs <ayar,bag,yay,adim,olay,dugme,zorluk,hesap,islev> <tel,dar,yat,yatdar,tab,tabyat,masa,genis>`
  oda fotoğrafı ve taşma denetimi, `mak.cjs hesap|dugme`, `g.cjs` oyun ekranları, `izgara.cjs <çıktı> <genişlik> <png…>` toplu bakış.
- `oda.cjs`'in zararsız uyarıları: `node far lit` (rozet kenardan taşar), Hesaplar'da `machine` (yana kayan raf), 320 px'te "Antrenman" ve "Rakibin dinlenmesi" (1–2 px).
- `ed.py`: `edit(yol, [(eski, yeni), …])`, her eski metin tam bir kez geçmeli.
- Dengeyi ölçen botlar repo kuralı gereği buraya konmadı; kalan işlerde gerekmiyor.
