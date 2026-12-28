# Kılıç Ustası: Arena — geliştirme kuralları

Türkçe arayüzlü, çevrimdışı oynanabilen 2D arena oyunu (PWA). `main` doğrudan GitHub Pages'ten
`https://nexxus61.github.io/kilic-ustasi-arena/` adresinde yayınlanır: **`main`'e giren her şey canlıdır.**
Dosyaların görevleri ve import yönleri için [README.md](README.md), sıradaki işler için [ROADMAP.md](ROADMAP.md).

## Değişmez kurallar

1. **Derleme yok.** Vite, Webpack, npm paketi veya TypeScript ekleme. Saf HTML, CSS ve `type="module"`.
   Tek dış bağımlılık, `js/cloud.js`'in çalışma anında `import()` ettiği `@supabase/supabase-js@2` (esm.sh).
2. **Adresler göreli.** Site bir alt dizinde yaşar; `/js/...` gibi kökten başlayan yol kullanma.
3. **Import yönü tek yönlü:** `config, update, data, draw-kit → costumes, intros, hazards, fx, draw-* → state → audio, passives, renderer, preview → game → wardrobe, encounter, cloud, account, admin → ui`.
   Hiçbir modül `ui.js`'i import etmez; ihtiyacı olanı `bindUi` / `bindPassives` / `bindCloud` / `initAccount` / `initAdmin` / `initWardrobe` / `initUpdate` ile alır.
4. **Oyun dengesi** (hasar, can, altın, süreler) yalnızca açıkça istendiğinde değişir. Ayrıntısı: *Denge, Kararlılık ve mola*.
5. **Savaş döngüsü 60 FPS kalır.** Kare başına ağ, `localStorage` taraması veya büyük nesne üretimi yapma. Ayrıntısı: *Çizim ve performans*.
6. Kod ve yorumlar mevcut üsluba uyar: Türkçe, kısa, "ne" değil "neden".

## `sw.js`: her sürümde

- Yeni yerel dosya eklediysen `ASSETS` listesine yaz. Listede olmayan dosya çevrimdışı oyunu bozar.
- **Herhangi bir** yayınlanan dosya değiştiyse `VERSION`'ı bir artır (`kilic-ustasi-v9` → `v10`).
  Artırmazsan oyuncular eski sürümde kalır.
- Oyuncunun gördüğü sürümün tek kaynağı `js/config.js` → `APP_VERSION`'dır; arayüze elle sürüm yazma.
- Yeni sürüm iner ve **bekler**: `install` içinde koşulsuz `skipWaiting()` çağırma. Oyuncu güncelleyince `js/update.js`
  `SKIP_WAITING` mesajını yollar ve sayfayı yeniler. Tek istisna, güncelleme düğmesi olmayan v6 ve öncesidir.
- Güncelleme yolu `localStorage`, IndexedDB ve bulut kaydına dokunmaz.
- Yalnızca oyunun kendi dosyaları önbellekten sunulur. `supabase.co`, `esm.sh`, Google ve tüm dış kökenler
  service worker'dan geçmez; çalışma anında önbelleğe hiçbir yanıt yazılmaz.
- `ignoreSearch: true` kalmalı: Google dönüşündeki `?code=…` aynı sayfayı bulmalı.

## Kayıt geri uyumluluğu

- Anahtar `kilic_ustasi_final_v1` ve IndexedDB `KilicUstasiArenaDB / saves / main` değişmez.
- Yeni alan eklerken `defaultSave()` + `normalizeSave()` birlikte güncellenir; eski kayıt hatasız açılmalı.
  Alan silme veya anlamını değiştirme.
- İlerleme sayılan yeni bir alan `progressOf()` içine de eklenir; yoksa çakışma penceresi farkı görmez.
  Admin'in düzenleyeceği bir alansa `js/admin.js` → `EDIT_KEYS` ve `describeChanges` de güncellenir.
- `save` canlı bağdır: başka modülde kopyasını saklama. Tamamlanan oyuncu işlemi `persist(true)`, savaş içi
  biriken değer `persistThrottled()` ile yazılır.
- İçeriği değişmeyen kayda yeni `updatedAt` verilmez. Sandbox'ın "bayt bayt aynı" garantisi buna dayanır.

## Kostümler ve tanıtımlar

- Kostüm yeteneğinin bütün sayıları ve bedelleri `js/costumes.js`'tedir; mağaza, savaş ve admin oradan okur. Başka yere sayı yazma.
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
- Demirci `max` değerleri düşürülmez: `normalizeSave` eski seviyeleri kırpar. Fiyat değişince altın iadesi yapılmaz.
- Denge değişikliğini gerçek motoru çalıştıran bir simülasyonla doğrula; simülasyon dosyaları repoya girmez.
- Kararlılık (`game.losses`) yalnızca bellektedir: kayda, buluta veya `progressOf()`'a girmez. Ayna Düellosu ve Sandbox'ta ne sayılır ne uygulanır.
- Demirci molası `FORGE_STOPS` bölümlerinin sonundadır: `game.mode` `'upgrade'` kalır ve `runBuffs` sıfırlanmaz. Moladan tek çıkış
  "Savaşa Dön"dür; başka her lobiye dönüş koşuyu eskisi gibi bitirir.
- Basılı saldırı `attackHolds` kümesinde parmak başına tutulur ve `clearInputs()` ile boşalır. Yeni bir saldırı girişi `doAttack()`'ı değil `pressAttack()`'ı çağırır.

## Çizim ve performans

- Dış görsel yok: karakter parçaları `draw-kit.js` → `part()` ile bir kez çizilip saklanır, savaşta yalnızca kopyalanır.
- `shadowBlur` ve kare başına gradient kullanma; ışıma için `glow()` var.
- Parçacıklar yalnızca `game.fx` havuzundan üretilir; kapasite sabittir. Yazı, şimşek ve gölge kopyalarının da üst sınırı vardır.
- Hit-stop en çok 40 ms'dir; kaybedilen süre `timeDebt` ile geri ödenir, saldırı beklemesi gerçek süreyle işler.
- Kare hızı uzun süre düşerse `guardPace` kaliteyi geçici indirir; oyuncunun kayıtlı ayarını değiştirmez.
- Mağaza ve tanıtım sahneleri savaştaki çizim fonksiyonlarını kullanır; ayrı bir önizleme çizimi yazma.

## Offline-first ve bulut

- Oyun her zaman yerel kayıttan açılır; **hiçbir bulut hatası oyunu durduramaz, bekletemez veya konsola hata basamaz.**
  İnternet yokken ve `js/config.js` boşken her şey çalışmalı.
- Buluta yazma yalnızca güvenli anlarda ve gecikmeli olur: `persist(true)`, yenilgi, lobiye dönüş, sayfadan çıkış,
  `online` olayı. Savaş içinden bulut çağrısı ekleme.
- **Farklı bir bulut kaydı sessizce ezilmez.** Bulut hâlâ bu cihazın son eşitlediği kopyaysa yazılır; değilse ve
  ilerleme farklıysa seçim oyuncuya sorulur. Yazma `client_updated_at` damgasıyla koşulludur.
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
- Sandbox açıkken `localStorage`, IndexedDB, `window.name` ve buluta oyun kaydı yazılmaz. Kaydı yazan yeni bir yol
  eklersen `isSandbox()` denetimini de ekle.
- Oyuncunun yazdığı metin (görünen ad, e-posta) yalnızca `textContent` ile gösterilir, `innerHTML` ile değil.
- Veritabanı değişikliği yeni bir `supabase/00N_*.sql` dosyasıyla gelir.

## Yasal sayfalar

Toplanan veri, hizmet sağlayıcı, reklam veya ödeme değişirse `privacy.html` ve `terms.html` **aynı PR'da** güncellenir.
Geliştirici ve veri sorumlusu yalnızca Hüseyin Kadıoğlu'dur; metinler tekil yazılır ("geliştirici", "biz" değil).
`privacy.html#veri-silme` adresi korunur.

## Test yaklaşımı

Repoda otomatik test paketi yoktur. Her değişiklikten sonra oyunu tarayıcıda **alt dizinden** sun ve dene
(repo klasörünün bir üstünde `python3 -m http.server 8000` → `http://localhost:8000/kilic-ustasi-arena/`).
Tarayıcı otomasyonu kullanırsan Supabase ve esm.sh isteklerini taklit et: test, canlı veritabanında hesap açmasın.

Yayından önce en az şunlar geçmeli, konsolda hata olmamalı:

- Çevrimdışı açılış ve bir bölümün oynanması; eski sürümden yeni `VERSION`'a geçiş (düğmeyle, bildirimle, kayıt bayt bayt
  aynı); `?code=…` ile açılış.
- Eski ve bozuk kayıtla açılış; yenileme sonrası ilerlemenin durması; iki sekme.
- Misafir → e-posta/Google bağlama (kimlik ve kayıt aynı), giriş, çakışma penceresinin iki seçeneği, çıkış, silme.
- `player` ve misafirde Ayarlar, Hesap ve duraklatmada hiçbir admin öğesinin DOM'da olmaması; admin'de iki düğme, duraklatma
  anahtarı ve oyun açıkken verilen/alınan yetki; ekle → kaydet → yedeğe dön akışı; Sandbox'ta her şeyi değiştirip çıkınca kaydın bayt bayt aynı kalması.
- Ara boss tanıtımları; 40/80/120/160 molasında kartların korunması; Kararlılık göstergesi (Ayna ve Sandbox'ta yok); VUR basılıyken joystick.
- Her kostümün yeteneği tetiklenmeli, Sv. 1 → 5 güçlenmeli; tanıtım ilk girişte açılmalı, ikincide açılmamalı.
- 320×568'den 1920×1080'e dikey, yatay ve çentikli ekranlarda taşma, çakışma veya basılamayan düğme olmaması.
