# Supabase Operasyonel Geçiş Kılavuzu (v1.3.3)

Bu kılavuz; canlı Supabase projesinde `002_hardening.sql` geçişini güvenle uygulamak, anonim kayıtlar için Cloudflare Turnstile'ı açmak ve `nexxus61.github.io` ortak kökeninden özel alan adına geçerken gereken kontrolleri tek yerde toplar.

---

## 1. Canlı Supabase'de `002_hardening.sql` Uygulama Adımları

### A) Uygulama öncesi salt okunur ön kontroller

Supabase Dashboard → **SQL Editor** içinde aşağıdaki sorguları tek tek çalıştırıp mevcut canlı veriyi kontrol edin:

```sql
-- 1. Canlı handle_new_user() gövdesini incele (OAuth meta verisinden ad alıyor mu?)
select pg_get_functiondef('public.handle_new_user()'::regproc);

-- 2. Yeni 2-20 karakter veya yasak karakter kuralına uymayan mevcut profiller var mı?
select id, display_name, char_length(btrim(display_name)) as len
from public.profiles
where display_name is null
   or display_name <> btrim(display_name)
   or char_length(btrim(display_name)) not between 2 and 20
   or display_name ~ '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202E\u202F\u205F\u2060-\u206F\u2800\u3000\u3164\uFEFF\uFFA0]';

-- 3. Varsayılan 'Savaşçı' dışında küçük/büyük harf duyarsız çakışan görünen ad var mı?
--    (Çakışma varsa CREATE UNIQUE INDEX öncesi bunları benzersizleştirin.)
select lower(btrim(display_name)) as norm_name, count(*) as cnt, array_agg(id) as ids
from public.profiles
where display_name is not null
  and btrim(display_name) <> ''
  and lower(btrim(display_name)) <> 'savaşçı'
group by 1
having count(*) > 1;

-- 4. 64 KB boyut sınırını aşan veya gold tavanını (> 999999999999) aşan mevcut kayıt var mı?
select user_id,
       pg_column_size(save_data) as col_bytes,
       octet_length(save_data::text) as text_bytes,
       gold,
       max_stage
from public.player_saves
where pg_column_size(save_data) >= 65536
   or octet_length(save_data::text) >= 65536
   or gold < 0
   or gold > 999999999999;
```

> **Not:** `002_hardening.sql` içindeki `profiles_display_name_safe`, `player_saves_size_check` ve `player_saves_gold_cap_check` kısıtları `NOT VALID` ile eklendiği için mevcut eski satırlar geçişi yarıda kesmez; ancak yeni tüm `INSERT`/`UPDATE` işlemlerinde anında zorunlu çalışır. Yalnızca **3. sorgudaki benzersiz ad çakışmaları** varsa indeks kurulmadan önce düzeltilmelidir.

### B) Geçişi çalıştırma

1. Supabase Dashboard → **SQL Editor** → yeni sorgu sekmesi açın.
2. `supabase/002_hardening.sql` dosyasının tamamını yapıştırıp **Run** ile çalıştırın.
3. Dosya idempotenttir; yeniden çalıştırıldığında hata vermez.

### C) Uygulama sonrası doğrulama sorguları

```sql
-- 1. profiles sütun yetkileri: authenticated için UPDATE yalnızca display_name üzerinde olmalı
select table_name, column_name, privilege_type, grantee
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
  and grantee = 'authenticated'
  and privilege_type = 'UPDATE';

-- 2. Yeni kısıtlar, tetikleyiciler ve indeksler
select conrelid::regclass as tbl, conname, convalidated, pg_get_constraintdef(oid)
from pg_constraint
where conname in (
  'profiles_display_name_safe',
  'player_saves_size_check',
  'player_saves_gold_cap_check'
);

select tgrelid::regclass as tbl, tgname
from pg_trigger
where not tgisinternal
  and tgname in ('trg_profiles_validate_display_name', 'trg_player_saves_sanitize');

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and indexname in ('profiles_display_name_lower_uniq', 'leaderboard_entries_rank_idx');

-- 3. Sunucu günü RPC testi (Türkiye saati YYYY-MM-DD dönmeli)
select public.get_server_day();

-- 4. Faz 4 leaderboard_entries RLS ve yetki kontrolü (anon/authenticated için yalnızca SELECT)
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'leaderboard_entries'
  and grantee in ('anon', 'authenticated');

select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'leaderboard_entries';
```

### D) Mevcut satırlar temizse kısıtları tam doğrulama (`VALIDATE CONSTRAINT`)

A bölümündeki **2.** ve **4.** ön kontrol sorguları **0 satır** döndürdüyse (veya sorunlu satırları temizledikten sonra) kısıtları tam doğrulanmış (`convalidated = true`) duruma geçirin:

```sql
alter table public.profiles     validate constraint profiles_display_name_safe;
alter table public.player_saves validate constraint player_saves_size_check;
alter table public.player_saves validate constraint player_saves_gold_cap_check;
```

---

## 2. Anonim Kayıtlar İçin Cloudflare Turnstile / CAPTCHA Açma Adımları

Anonim misafir oturumlarının (`signInAnonymously`) bot tarafından suistimal edilmesini engellemek için:

1. **Cloudflare Dashboard → Turnstile → Add widget:**
   - Hostnames alanına oyunun yayınlandığı alan adını ekleyin (`nexxus61.github.io` veya yeni özel alan adınız; yerel geliştirme gerekiyorsa `localhost`).
   - Widget mode: **Managed** (veya Invisible).
   - Oluşturulan **Site Key** ve **Secret Key** değerlerini kaydedin.
2. **İstemci ve yasal hazırlık (canlıda açmadan ÖNCE):**
   - Supabase Auth altında CAPTCHA etkinleştirildiği anda `signInAnonymously()` ve `signUp()` istekleri geçerli `captchaToken` bekler; istemci token göndermiyorsa canlı misafir kayıtları reddedilir.
   - Bu yüzden canlıda açmadan önce:
     - İstemcide Turnstile widget'ı bağlanmalı (`options: { captchaToken }`).
     - `index.html` içindeki CSP başlığına Cloudflare Turnstile için gereken kökenler (`script-src`, `frame-src`, `connect-src` → `https://challenges.cloudflare.com`) eklenmeli.
     - Yeni üçüncü taraf sağlayıcı olarak Cloudflare, `privacy.html` (ve gerekirse `terms.html`) içine aynı PR'da eklenmelidir (`CLAUDE.md` kuralı).
3. **Supabase Dashboard → Authentication → Attack Protection (Bot and Abuse Protection):**
   - **Enable CAPTCHA protection** anahtarını açın.
   - Provider: **Cloudflare Turnstile** seçin ve **Secret Key** değerini yapıştırıp kaydedin.
4. **Doğrulama:**
   - Gizli pencerede oyunu açıp misafir hesabı oluştuğunu, geçersiz/boş token ile gönderilen doğrudan `POST /auth/v1/signup` isteğinin `400` ile reddedildiğini doğrulayın.

---

## 3. `nexxus61.github.io` → Özel Alan Adı Geçiş Kontrol Listesi

GitHub Pages ortak kökeninden (`https://nexxus61.github.io/kilic-ustasi-arena/`) özel bir alan adına (ör. `https://kilicustasi.com/`) geçerken güncellenecek tüm noktalar:

- [ ] **GitHub Pages & DNS:**
  - Alan adı sağlayıcısında CNAME / A / AAAA kayıtlarını tanımlayın.
  - Repo Settings → Pages → Custom domain girin ve **Enforce HTTPS** seçeneğini etkinleştirin.
- [ ] **Supabase Authentication (URL Configuration):**
  - **Site URL:** `https://<yeni-alan-adin>/` olarak güncelleyin.
  - **Redirect URLs:** `https://<yeni-alan-adin>/**` (ve tam kök URL) ekleyin. Geçiş süresince eski `https://nexxus61.github.io/kilic-ustasi-arena/` adresini geçici olarak tutup geçiş tamamlanınca kaldırın.
- [ ] **Google Cloud Console (Google OAuth):**
  - OAuth consent screen → Authorized domains ve uygulama ana sayfa / gizlilik politikası / koşullar URL'lerini yeni alan adına güncelleyin.
  - OAuth 2.0 Client → Authorized JavaScript origins listesine yeni kökeni ekleyin. (Authorized redirect URI olan `https://skuiralxzxmxgbvtopti.supabase.co/auth/v1/callback` Supabase özel alan adı alınmadıkça aynı kalır.)
- [ ] **`manifest.json`:**
  - Kök dizinden yayınlanacaksa `"id": "/kilic-ustasi-arena/"` alanını `"id": "/"` yapın. *(Not: `id` değişikliği mevcut kurulu PWA'larda ayrı uygulama olarak görünür.)*
- [ ] **`index.html` (CSP ve meta bağlantılar):**
  - `Content-Security-Policy` içinde `connect-src` değerini kontrol edin (Supabase özel alan adı kullanılacaksa güncelleyin; Turnstile açılacaksa `https://challenges.cloudflare.com` izinlerini ekleyin).
  - Satır içi iki `<script>` bloğundan biri değişirse SHA-256 özetlerini yenileyin.
- [ ] **`sw.js`:**
  - `VERSION` değerini bir artırın. `CACHE_PREFIX` artık tek başına yeni kökende yaşar; eski `github.io` önbellekleriyle çakışmaz.
- [ ] **Yasal sayfalar ve dokümantasyon:**
  - `privacy.html` (yayın adresi + `#veri-silme` içindeki `nexxus61.github.io` site verisi temizleme satırı).
  - `terms.html` (yayın adresi).
  - `README.md` ve `CLAUDE.md` (canlı adres satırları).
- [ ] **Oyuncu kaydı geçiş notu:**
  - `localStorage` ve IndexedDB tarayıcı kökeni (`origin`) bazlıdır. Eski alan adındaki oyuncuların ilerlemesi yeni alan adına otomatik taşınmaz; geçiş öncesi oyunculara hesap bağlamaları (bulut kayıt) veya **Ayarlar → Kayıt Kodu** ile yedek almaları duyurulmalıdır.
