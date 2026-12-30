# Kılıç Ustası: Arena — geliştirme kuralları

Türkçe arayüzlü, çevrimdışı oynanabilen 2D arena oyunu (PWA). `main` doğrudan GitHub Pages'ten
`https://nexxus61.github.io/kilic-ustasi-arena/` adresinde yayınlanır: **`main`'e giren her şey canlıdır.**
Dosyaların görevleri ve import yönleri için [README.md](README.md), sıradaki işler için [ROADMAP.md](ROADMAP.md).

## Değişmez kurallar

1. **Derleme yok.** Vite, Webpack, npm paketi veya TypeScript ekleme. Saf HTML, CSS ve `type="module"`.
   Tek dış bağımlılık, `js/vendor/` altındaki sürümü sabit `@supabase/supabase-js` dosyasıdır; `js/cloud.js` internet varken `import()` eder.
   Çalışma anında dış siteden kod yüklenmez. Yükseltince dosya adı, `cloud.js` → `SUPABASE_JS`, `sw.js` ve README birlikte değişir.
2. **Adresler göreli.** Site bir alt dizinde yaşar; `/js/...` gibi kökten başlayan yol kullanma.
3. **Import yönü tek yönlü:** `config, update, data, icons, draw-kit → costumes, intros, hazards, fx, draw-* → state → quality → audio, passives, mirror, renderer, preview → game → wardrobe, encounter, cloud, account, admin → ui`.
   Hiçbir modül `ui.js`'i import etmez; ihtiyacı olanı `bindUi` / `bindPassives` / `bindMirror` / `bindCloud` / `initAccount` / `initAdmin` / `initWardrobe` / `initUpdate` ile alır.
4. **Oyun dengesi** (hasar, can, altın, süreler) yalnızca açıkça istendiğinde değişir. Ayrıntısı: *Denge, Kararlılık ve mola*.
5. **Savaş döngüsü 60 FPS kalır.** Kare başına ağ, `localStorage` taraması veya büyük nesne üretimi yapma. Ayrıntısı: *Çizim ve performans*.
6. Kod ve yorumlar mevcut üsluba uyar: Türkçe, kısa, "ne" değil "neden".

## `/v2/` çalışma alanı (istisna)

- `v2/`, `../js/` ve `../css/`'ten hiçbir şey almayan ayrı bir alandır; kuralları [v2/ARCHITECTURE.md](v2/ARCHITECTURE.md)'dedir. `ASSETS`'e yazılmaz,
  yalnızca `v2/` değişince `VERSION` artmaz ve `v2/sw.js` beklemeden devreye girer. v2 v1'in anahtarına, önbelleğine ve buluta yazmaz (`tests/v2.isolation.test.mjs` denetler).
- Kalıcı bir v2 dalı yoktur. Her iş `main`'den açılan kendi dalında yürür (ör. `feat/v2-paket-1-savas`), adım adım commit ve push edilir, `main`'e taslak PR ile gelir ve sahibi onaylamadan birleştirilmez.
- **Dondurulan işler:** `v1.4.0` zorluk planı ve v1'in 4. fazı (sıralama ve PvP) resmen donduruldu; sahibi açıkça yeniden açmadan ele alınmaz. Yeni oynanış v2'de geliştirilir.

## `sw.js`: her sürümde

- Yeni yerel dosya eklediysen `ASSETS` listesine yaz. Listede olmayan dosya çevrimdışı oyunu bozar.
- **Herhangi bir** yayınlanan dosya değiştiyse `VERSION`'ı bir artır (`kilic-ustasi-v11` → `v12`).
  Artırmazsan oyuncular eski sürümde kalır.
- Oyuncunun gördüğü sürümün tek kaynağı `js/config.js` → `APP_VERSION`'dır; arayüze elle sürüm yazma.
- Yeni sürüm iner ve **bekler**: `install` içinde koşulsuz `skipWaiting()` çağırma. Oyuncu güncelleyince `js/update.js`
  `SKIP_WAITING` mesajını yollar ve sayfayı yeniler. Tek istisna, güncelleme düğmesi olmayan v6 ve öncesidir.
- Güncelleme yolu `localStorage`, IndexedDB ve bulut kaydına dokunmaz.
- Yalnızca oyunun kendi dosyaları önbellekten sunulur. `supabase.co`, Google ve tüm dış kökenler
  service worker'dan geçmez; çalışma anında önbelleğe hiçbir yanıt yazılmaz.
- `ignoreSearch: true` kalmalı: Google dönüşündeki `?code=…` aynı sayfayı bulmalı.
- `index.html`'deki CSP dardır: satır içi `onclick` yazılmaz, `'unsafe-inline'` betik izni eklenmez. İki satır içi betikten biri değişirse
  `sha256-…` özeti de yenilenir (tarayıcı konsolu yenisini yazar); Supabase adresi değişirse `connect-src` de değişir.

## Kayıt geri uyumluluğu

- Anahtar `kilic_ustasi_final_v1` ve IndexedDB `KilicUstasiArenaDB / saves / main` değişmez.
- Yeni alan eklerken `defaultSave()` + `normalizeSave()` birlikte güncellenir; eski kayıt hatasız açılmalı.
  Alan silme veya anlamını değiştirme.
- İlerleme sayılan yeni bir alan `progressOf()` içine de eklenir; yoksa çakışma penceresi farkı görmez.
  Admin'in düzenleyeceği bir alansa `js/admin.js` → `EDIT_KEYS` ve `describeChanges` de güncellenir.
- Dışarıdan gelen kayda güvenilmez: `normalizeSave` uçuk `updatedAt`'i, altını (`GOLD_CAP`) ve görüntü seviyelerini kırpar. Kayıt `window.name` gibi
  başka sitenin yazabildiği bir yerden okunmaz. `pvpUnlocked` yalnızca Gerçek Ayna zaferinden türer.
- Tanınmayan kostüm, rün, ustalık ve ulti kimliği silinmez (yeni sürümden gelmiş olabilir); ek alanlar toplam 4 KB'a kadar taşınır. Savaş ve
  mağaza bu yüzden `save.skinId` / `save.ultId` yerine `skin()` ve `ult()` okur.
- Kayıt şeması eski sürümün bozacağı biçimde değişirse `SCHEMA_VERSION` artırılır: eski sürüm o kaydı buluta geri yazmaz, güncelleme ister.
- Gün yalnızca ileri gider: ödül ve görev denetimi `dailyClaimed()` / `ensureDailyReset()` ile yapılır, tarih eşitliğiyle değil.
  Bugünün tek kaynağı `todayStr()`'dir: çevrimiçiyken sunucunun günü (`get_server_day()`), yoksa cihazın günü.
- Kod yükleme, sıfırlama ve geri alma `ui.js` → `replaceAfterAsk`'tan geçer: önce sorar, eskisini `kilic_ustasi_backup_v1`'e yazar.
- Süren koşu `kilic_ustasi_run_v1`'dedir (yalnızca bu cihaz; kayda, buluta ve `progressOf()`'a girmez). `game.js` → `checkpoint` bölüm ve dalga başında,
  duraklatınca ve bölüm sonunda yazar; kare başına yazılmaz. Kart çarpanı dosyadan okunmaz, kademelerden hesaplanır. Can da saklanır: çıkıp dönmek savaşı yenilemez.
- Koşudaki `power` damgası satın alımlarla uyuşmazsa koşu geçersizdir. Güç satan veya başka savaş başlatan yeni bir düğme `ui.js` → `guardRun`'dan geçer
  (önce sorar, sonra siler); bölge finali molasında sormaz, damgayı yeniler.
- Günlük sayaç eklersen (`adUse` gibi) `resetDailyIfNeeded` içinde ileri-tarih kuralıyla sıfırlanır.
- `save` canlı bağdır: başka modülde kopyasını saklama. Tamamlanan oyuncu işlemi `persist(true)`, savaş içi
  biriken değer dalga başında `persist(false)`, arada en çok 12 sn'de bir `persistThrottled()` ile yazılır.
- İçeriği değişmeyen kayda yeni `updatedAt` verilmez. Sandbox'ın "bayt bayt aynı" garantisi buna dayanır.

## Kostümler ve tanıtımlar

- Kostüm yeteneğinin bütün sayıları ve bedelleri `js/costumes.js`'tedir; mağaza, savaş ve admin oradan okur. Başka yere sayı yazma.
- Kostümler fiyat sırasıyla güçlenir (Sv. 1 ve Sv. 5: tek hedef, kalabalık, bölüm geçme). Bir yeteneği değiştirince on kostümü birlikte ölç.
- Sersemletme (`daze`), Gölge perdesi (`veil`) ve süpernova yenilemesi bölümler içindir; aynaya karşı işlemez (`DUEL.costumeGuard`).
- Yetenek hasarı `bindPassives`'teki `strike` ile verilir: kritik, kombo, rün veya başka bir yetenek tetiklemez.
- `costumeLevels` her kostüm için 1–5'tir ve kostüm kaldırılsa da silinmez. Yükseltme yokken `progressOf()` metni v1.0.x ile aynı kalır.
- Boss saldırıları `data.js` → `BOSS_KITS` satırından okunur (yelpaze, sarsıntı, hamle, yavaşlatma); savaş, uyarı çizimi ve tanıtım sahnesi aynı satırı kullanır.
  Ara boss `mid: true` taşır; ana boss can çarpanını almaz.
- Yeni rakip veya tuzak eklersen: `data.js`, `draw-enemy.js` / `draw-hazard.js` görünümü ve `intros.js` metni birlikte gelir.
  İlk çıktığı bölüm `stage` alanından okunur, elle ikinci kez yazılmaz.
- Tanıtım açıkken `game.mode === 'intro'`'dur: sayaçlar durur, HUD kapalıdır. `seenIntros` yalnızca "Savaşa Başla"da yazılır.
  Alanı olmayan eski kayıtta geçilmiş bölümlerin unsurları, v1.1.0 kaydında da geçilmiş bölümlerin ara bossları görülmüş sayılır.
  Boş `seenIntros` bilerek sıfırlama demektir, doldurulmaz.

## Denge, Kararlılık ve mola

- Zorluk eğrileri (`STAGE_CURVE`), boss çarpanları ve öfkesi, ulti, ustalık ve kart sayıları `js/data.js`'tedir. Açıklama metinleri aynı
  sabitlerden üretilir; `game.js`'e veya metne ikinci kez sayı yazma.
- Altın: Bereket seviyeleri toplanır, Midas Mührü ve Altın Ustalığı üstüne ayrı ayrı çarpılır (`goldMult`). Demirci bedeli `forgeCost`'tan okunur.
- İlk Kesim Ödülü (`BOSS_FIRST_CLEAR`) boss başına bir kezdir; altın çarpanından ve reklamla katlanan bonustan etkilenmez.
- Ustalık havuzu haklardan (6) büyüktür ve seçilmemişlerin hepsi sunulur. Yeni ustalık sona eklenir, kimliği değişmez.
- Demirci `max` değerleri düşürülmez: `normalizeSave` eski seviyeleri kırpar. Fiyat değişince altın iadesi yapılmaz.
- Denge değişikliğini gerçek motoru çalıştıran bir simülasyonla doğrula; simülasyon dosyaları repoya girmez.
- Okçu ve büyücü yalnızca `AI_TUNING.shooter` menzilinde ve ekran içindeyken nişan alır (`renderer.js` → `inView`); dışarıdan gelen mermiyi `drawIncoming` gösterir.
- Kararlılık (`game.losses`) yalnızca bellektedir: kayda, buluta veya `progressOf()`'a girmez. Ayna Düellosu ve Sandbox'ta ne sayılır ne uygulanır.
- Zafer nefesi: son vuruşta ödül hemen işlenip kaydedilir (`settleClear` / `winMirror`), sonuç ekranı `beginVictory` süresi dolunca açılır. `game.mode`
  bu sırada `playing` / `mirror` kalır; savaş eylemi ve hasar `isActive()`'e değil `canAct()`'e bakar. Son rakiple aynı karede ölen oyuncu kazanır (`battleWon`).
- `game.rankedMode` Faz 4 kancasıdır: yalnızca bellektedir, arayüzde açan düğme yoktur ve `leaveBattle()` kapatır. Açıkken Kararlılık ve reklam yoktur, en çok
  `RANKED_CARD_CAP` kart birikir; kenarda duran normal koşu kaydına (`kilic_ustasi_run_v1`) yazılmaz ve o kayıt silinmez.
- Lobiye veya Demirci'ye çıkan yeni bir düğme `leaveRun()`'dan geçer: koşu kayıtlı değilse kartlar sorulmadan silinmez.
- Demirci molası `FORGE_STOPS` bölümlerinin sonundadır: `game.mode` `'upgrade'` kalır ve `runBuffs` sıfırlanmaz. Moladan tek çıkış
  "Savaşa Dön"dür; lobiye dönülünce koşu kayıtlı kalır, ama oradaki alışveriş onu bitirir.
- `atkTimer`'ın eksi artanı sonraki savuruşa taşınır; saldırı hızı kare hızına bağlı değildir. `clearInputs()` yürüme tuşlarını bırakmaz, yalnızca `blur` bırakır.
- Basılı saldırı `attackHolds` kümesinde parmak başına tutulur ve `clearInputs()` ile boşalır. Yeni bir saldırı girişi `doAttack()`'ı değil `pressAttack()`'ı çağırır.

## Ayna Düellosu

- Rakibin aklı `js/mirror.js`'tedir; kademe tablosu (`MIRROR_AI`), `WARP`, `CLASH`, `DUEL` ve `DNA_NORM` `js/data.js`'te, gölge katsayıları `costumes.js` → `shadow`'dadır.
  `mirror.js` ses ve hasarı `bindMirror` ile alır; `draw-mirror.js` yalnızca okur.
- Ayna, oyuncunun **o an** kuşandığı kostümü ve seviyesini taşır. Anlık görüntüye (`snapshots`) yeni alan eklenmez; `normalizeSave` bilinmeyeni siler.
- Savaş DNA'sı aynanın uyarı süresini değiştirmez. Saldırı, ATIL ve DÖN yalnızca rakip `DUEL_RANGE` içindeyken sayılır.
- Aynanın her saldırısı ve gölge yeteneği önce uyarılır; oyuncu hiçbir zaman tam kilitlenmez. Tek bir gölge yeteneği maksimum canın %12'sini aşamaz, yanmayı ATIL söndürür (tutuşma darbesi `flare` geri gelmez, tavana dahildir).
- Düelloya özel kurallar yalnızca `DUEL`'dedir: Kan Kılıcı ×0,4, Zaman Dondurma en çok 2 sn, **Demir İrade'nin %12 hasar azaltması düelloda işlemez** (kalkanı gelir,
  bölümlerde azaltma aynen sürer). Kararlılık da işlemez. Bunlar değişirse mağaza/ustalık metni ve Ayna ekranının açıklaması aynı sabitten güncellenir.
- Kılıç Çarpışması bilinçli bir basış ister: basılı tutulan tuşun kendi savuruşu (`doAttack(true)`) sayılmaz. Dokunmatik payı `player.touch`'tan okunur.
- Ayna kostümü ve ultisi yalnızca Sandbox'ta seçilebilir (`game.mirrorLook`); kayda girmez.

## Çizim ve performans

- Dış görsel yok: karakter parçaları `draw-kit.js` → `part()` ile bir kez çizilip saklanır, savaşta yalnızca kopyalanır.
- `shadowBlur` ve kare başına gradient kullanma; ışıma için `glow()`, boyu değişmeyen ışıma (aura, lamba, mermi) için dünya koordinatı alan `halo()` var.
- Yazılım çiziminde pahalı olanlar sırasıyla: büyük ışıma, döndürülen görüntü (düz kopyanın 3 katı), geniş çizgi. Gözle görülmeyen eğim uygulanmaz;
  dönen küçük parça `save/rotate/restore` yerine tek `setTransform` ile yerleştirilir. Kare başına kapanış, dizi veya renk metni üretilmez.
- Yeni rakibin görüntüleri `warmEnemy` / `warmHero` ile doğmadan sıraya alınır; ilk karede hazırlanan görüntü takılma yaratır.
- Savaş dışında arka plan `menuFps` hızında çizilir. Canlı tuvalin üstündeki öğeye `backdrop-filter` konmaz; HUD, metni ancak ham sayı değişince üretir.
- Uyarı alanı hasarın değdiği yere kadar çizilir: yarıçaplar `data.js`'ten okunur (`slamRadius`, `MIRROR_AI.cut`, `PLAYER_R`), çizime elle sayı yazılmaz.
- Bütün rakip ve tuzak uyarıları `draw-kit.js` → `warnArea` / `warnDisc` / `warnLines` ile çizilir (koyu alt katman, dolgu, açık kenar). Arena zeminleri nötr kalır;
  kırmızı ve doygun renk yalnızca duvar süslerinde olabilir, yoksa uyarılar okunmaz.
- Zemin `draw-arena.js` önbelleğinden `zoom × dpr` çözünürlükte, tam piksele ve ölçeklenmeden kopyalanır; yalnızca `applySize` veya tema değişiminde kurulur.
  32 MB'ı aşacak ekranda önbellek tavana sığan ölçekte kurulur ve büyütülerek çizilir; kapatılmaz, arena süsleri kaybolmaz.
- Parçacıklar yalnızca `game.fx` havuzundan üretilir; kapasite sabittir. Yazı, şimşek ve gölge kopyalarının da üst sınırı vardır.
- Hit-stop en çok 40 ms'dir; kaybedilen süre `timeDebt` ile geri ödenir, saldırı beklemesi gerçek süreyle işler.
- Grafik seviyeleri ve sınırları yalnızca `quality.js` → `PROFILES`'tadır. Çizim modülleri seviyeyi değil `view` bayraklarını (`halo`, `light`, `trim`, `body`) okur.
  Seviye oynanışı değiştirmez: `zoom`, `inView`, uyarılar, mermiler, kalkan, can çubukları ve Clash anı her seviyede aynıdır. Düşük'te ışıması kalkan mermi açık çerçeve alır.
- Kalite ve koruma tercihi `kilic_ustasi_device_v1`'dedir: kayda, buluta, `progressOf()`'a girmez, `updatedAt`'i değiştirmez. Eski `save.gfx` yalnızca bir kez devralınır, silinmez.
- `guardPace` yalnızca **Otomatik Kalite Koruması** açıkken işler ve oyuncunun ayarını değiştirmez. Savaş sırasında yalnızca efekt kademesi iner; çözünürlük `calmMoment()`'te
  (savaş başı, duraklatma, bölüm sonu) değişir. Yeni bir ekran geçişi savaşı durduruyorsa `calmMoment()` çağırır.
- 🪙, 🪞 ve 🩸 eski cihazlarda boş kutu görünür: metinde yazılır ama ekrana `icons.js` → `rich()` (düz metin) veya `withIcons()` (oyunun kendi
  HTML kalıbı) ile basılır; tuvale yazılmaz. Unicode 11 ve sonrası başka emoji ekleme.
- Titreşme düğmesi `shakeOn` ile `hapticOn`'u birlikte çevirir; `shakeOn`, `hapticOn`, `musicOn`, `sfxOn` cihazındır, buluttan gelen kayıt değiştirmez.
- Mağaza ve tanıtım sahneleri savaştaki çizim fonksiyonlarını kullanır; ayrı bir önizleme çizimi yazma.

## Ses

- Dış ses dosyası yok; yeni efekt `js/audio.js`'teki tarif tablolarına eklenir ve `play()` üzerinden çalar. Aynı anda en çok 24 kaynak, aynı türden 35 ms'de bir başlangıç,
  biten düğüm `disconnect()` edilir. `destination`'a doğrudan bağlanma: zincir ana kazanç → sınırlayıcı → çıkış.
- Bağlam çalışmıyorken (sessiz, arka plan, iOS `interrupted`) kaynak oluşturulmaz; yoksa hepsi dönüşte aynı anda çalar.

## Offline-first ve bulut

- Oyun her zaman yerel kayıttan açılır; **hiçbir bulut hatası oyunu durduramaz, bekletemez veya konsola hata basamaz.**
  İnternet yokken ve `js/config.js` boşken her şey çalışmalı.
- Buluta yazma yalnızca güvenli anlarda ve gecikmeli olur: `persist(true)`, yenilgi, lobiye dönüş, sayfadan çıkış,
  `online` olayı. Savaş içinden bulut çağrısı ekleme.
- **Farklı bir bulut kaydı sessizce ezilmez.** Bulut hâlâ bu cihazın son eşitlediği kopyaysa yazılır; değilse ve
  ilerleme farklıysa seçim oyuncuya sorulur. Bu cihaz son eşitlemeden beri ilerlemediyse sorulmaz, bulut alınır. Yazma `client_updated_at` damgasıyla koşulludur.
- Kalıcı hesaptan çıkınca veya hesap silinince kendiliğinden misafir hesabı açılmaz.

## Admin ve güvenlik

- Yetkinin tek kaynağı sunucudaki `profiles.role`'dür. Rol hiçbir yere kaydedilmez; URL, `localStorage` veya
  dışa aktarılan bir fonksiyonla verilemez. Panel DOM'u yetki yokken hiç kurulmaz.
- Panele giriş, Ayarlar ve Hesap ekranlarının altındaki tek **🛠️ Admin Paneli** düğmesidir; gizli dokunuş veya klavye kısayolu ekleme.
  Düğme, anahtar ve panel `index.html`'de durmaz: yalnızca `isAdmin()` doğruyken `js/admin.js` kurar, yetki düşünce DOM'dan kaldırır.
- Lobi ve HUD admin hesabında da normal oyuncununkiyle birebir aynıdır. Duraklatma ekranı da öyledir; tek istisna, adminin Ayarlar'daki
  "Duraklatma menüsünde Admin kısayolunu göster" anahtarını açmasıdır (varsayılan kapalı, cihazda durur, yetki vermez).
- Rol; Ayarlar veya Hesap açılınca (en çok 30 sn'de bir) ve "Şimdi Eşitle"de sunucudan yeniden okunur.
- Kalıcı Hesap Düzenleyici taslak üzerinde çalışır; gerçek kayda yalnızca "Değişiklikleri Kaydet" yazar. Değişiklik öncesi
  yedek bellekte tutulur ve ilk kayıttan sonra kendiliğinden yenilenmez.
- İstemci kodu değiştirilebilir. Bu yüzden tarayıcıdaki denetim yalnızca arayüzdür; **sunucuda korunması gereken
  her şey RLS veya veritabanı fonksiyonuyla korunur.** Oyuncu kendi kaydındaki altını değiştirebilir: çevrimiçi
  yarışma eklenirse sonuçlar sunucuda doğrulanmalı.
- Yalnızca *publishable* anahtar repoya girer. `service_role` / *secret* anahtar asla.
- Sandbox açıkken `localStorage`, IndexedDB ve buluta oyun kaydı yazılmaz. Kaydı yazan yeni bir yol
  eklersen `isSandbox()` denetimini de ekle.
- Oyuncunun yazdığı metin (görünen ad, e-posta) yalnızca `textContent` ile gösterilir, `innerHTML` ile değil.
- Veritabanı değişikliği yeni bir `supabase/00N_*.sql` dosyasıyla gelir; art arda çalıştırılabilir olmalı ve oyun, dosya canlıda yokken de çalışmalı.
  Yeni bir RPC veya tabloyu istemci deneyerek aramaz (404 konsola hata yazar): dosya `profiles.db_version` değerini artırır, `cloud.js` ona bakar.
- `player_saves` tetikleyicisi (`sanitize_player_save`) `normalizeSave` ile aynı sonucu vermelidir: `GOLD_CAP`, `MAX_STAGE`, demirci `max` değerleri veya
  Gerçek Ayna anahtarı değişirse yeni bir SQL dosyası da gelir. Yasak ad karakterleri `cloud.js` ve SQL'de aynıdır (birim testi denetler).

## Yasal sayfalar

Toplanan veri, hizmet sağlayıcı, reklam veya ödeme değişirse `privacy.html` ve `terms.html` **aynı PR'da** güncellenir.
Geliştirici ve veri sorumlusu yalnızca Hüseyin Kadıoğlu'dur; metinler tekil yazılır ("geliştirici", "biz" değil).
`privacy.html#veri-silme` adresi korunur.

## Test yaklaşımı

`node --test`, `tests/` altındaki birim testlerini çalıştırır (paket kurmaz, ağa çıkmaz); oyunun kendisini denemez. Her değişiklikten sonra oyunu tarayıcıda **alt dizinden** sun ve dene
(repo klasörünün bir üstünde `python3 -m http.server 8000` → `http://localhost:8000/kilic-ustasi-arena/`).
Tarayıcı otomasyonu kullanırsan Supabase isteklerini taklit et: test, canlı veritabanında hesap açmasın.

Yayından önce en az şunlar geçmeli, konsolda hata olmamalı:

- Çevrimdışı açılış ve bir bölümün oynanması; eski sürümden yeni `VERSION`'a geçiş (düğmeyle, bildirimle, kayıt bayt bayt
  aynı); `?code=…` ile açılış.
- Eski ve bozuk kayıtla açılış; yenileme sonrası ilerlemenin durması; iki sekme.
- Başka kökenden `window.open(adres, 'KUA_SAVE_V2:…')` ile açılınca kaydın değişmemesi; bütün ekranlarda ve bulut girişinde sıfır CSP hatası.
- Kod yükleme, sıfırlama ve "Son İşlemi Geri Al"; saat ileri-geri alınınca ödülün yenilenmemesi; daha yeni şemalı bulut kaydının ezilmemesi.
- İki cihaz: yalnızca biri ilerlediyse pencere çıkmadan eşitlenir, ikisi de ilerlediyse pencere çıkar.
- Zafer nefesi: havadaki mermi, tuzak ve yanma öldürmez; nefeste Esc, sekme gizleme ve döndürme; ödül tam bir kez verilir.
- Misafir → e-posta/Google bağlama (kimlik ve kayıt aynı), giriş, çakışma penceresinin iki seçeneği, çıkış, silme.
- `player` ve misafirde Ayarlar, Hesap ve duraklatmada hiçbir admin öğesinin DOM'da olmaması; admin'de iki düğme, duraklatma
  anahtarı ve oyun açıkken verilen/alınan yetki; ekle → kaydet → yedeğe dön akışı; Sandbox'ta her şeyi değiştirip çıkınca kaydın bayt bayt aynı kalması.
- Koşuya Devam Et: bölüm sonunda ve savaş ortasında sekme yenileme, aynı kartların sunulması, lobide Demirci/Rün/Kostüm/bölüm/Ayna onayı, molada onaysız
  alışveriş, yenilgide silinme; ustalık sıfırlama; İlk Kesim'in bir kez verilmesi; reklam haklarının bitmesi.
- Grafik: üç seviyede altı arena, Obsidyen Golem, çarpışma anı ve Zaman Çarpıtma; savaş içinden seviye değişimi; koruma açıkken yavaş işlemcide savaş ortasında
  tuvalin yeniden kurulmaması, kapalıyken seviyenin hiç değişmemesi; ayar değişince buluta yazma olmaması; yeni cihazda ilk öneri.
- Ara boss tanıtımları; 40/80/120/160 molasında kartların korunması; Kararlılık göstergesi (Ayna ve Sandbox'ta yok); VUR basılıyken joystick.
- Ayna Düellosu: her kademede kesik, ileri kademelerde ATIL/DÖN/ULTİ; çarpışma (klavye ve dokunmatik), yanmanın ATIL ile sönmesi, Zaman Çarpıtma'dan kaçış, "Sonraki Kademe".
- 1/45/85/125/165. bölüm ve Ayna arenasında uyarıların okunması; en yoğun savaşta ses tepe değerinin 1,0'ın altında kalması.
- Her kostümün yeteneği tetiklenmeli, Sv. 1 → 5 güçlenmeli; tanıtım ilk girişte açılmalı, ikincide açılmamalı.
- 320×568'den 1920×1080'e dikey, yatay ve çentikli ekranlarda taşma, çakışma veya basılamayan düğme olmaması.
