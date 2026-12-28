# Supabase Operasyonel Geçiş Kılavuzu (v1.3.3)

Bu kılavuz; canlı Supabase projesinde `002_hardening.sql` geçişini güvenle uygulamak, anonim kayıtlar için Cloudflare Turnstile'ı açmak ve `nexxus61.github.io` ortak kökeninden özel alan adına geçerken gereken kontrolleri tek yerde toplar.

---

## 1. Canlı Supabase'de `002_hardening.sql` Uygulama Adımları

### A) Uygulama öncesi salt okunur ön kontroller

Supabase Dashboard → **SQL Editor** içinde aşağıdaki sorguları tek tek çalıştırın:

```sql
-- 1. Canlıdaki fonksiyon ve tetikleyiciler 001_initial_schema.sql ile aynı mı? (Fark varsa canlı geçerlidir.)
--    handle_new_user() OAuth adını yazıyorsa sorun değildir: 002 o adı onarır veya "Savaşçı" yapar.
select pg_get_functiondef('public.handle_new_user()'::regprocedure);
select tgrelid::regclass, tgname, pg_get_triggerdef(oid) from pg_trigger
where not tgisinternal and tgrelid in ('auth.users'::regclass, 'public.profiles'::regclass, 'public.player_saves'::regclass);

-- 2. Yeni kurala uymayan görünen adlar. Geçişi durdurmaz; D adımından önce onarılır.
select id, display_name, char_length(display_name) as len
from public.profiles
where display_name <> btrim(display_name)
   or char_length(display_name) not between 2 and 20
   or display_name ~ '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\U000E0000-\U000E0FFF]';

-- 3. Çakışan görünen adlar ("KILIÇ" ile "kılıç" aynı sayılır). 0 SATIR DÖNMELİDİR; yoksa benzersiz indeks kurulamaz.
select lower(translate(btrim(display_name), E'İIı\uFE0E\uFE0F', 'iii')) as anahtar,
       count(*), array_agg(id order by created_at) as ids
from public.profiles
where btrim(display_name) <> ''
  and lower(translate(btrim(display_name), E'İIı\uFE0E\uFE0F', 'iii')) <> 'savaşçi'
group by 1
having count(*) > 1;

-- 4. Boyut veya altın sınırını aşan kayıtlar. Geçişi durdurmaz.
select user_id, pg_column_size(save_data) as disk, octet_length(save_data::text) as metin, gold
from public.player_saves
where pg_column_size(save_data) >= 65536
   or octet_length(save_data::text) >= 65536
   or gold not between 0 and 999999999999;
```

3. sorgu satır döndürürse her adı en eski hesapta bırakıp diğerlerini varsayılana çevirin:

```sql
update public.profiles p set display_name = 'Savaşçı'
from (
  select id, row_number() over (
    partition by lower(translate(btrim(display_name), E'İIı\uFE0E\uFE0F', 'iii')) order by created_at, id) as sira
  from public.profiles
) d
where d.id = p.id and d.sira > 1;
```

> Kısıtlar `NOT VALID` eklenir: eski satırlar geçişi durdurmaz, ama yeni her `INSERT`/`UPDATE` denetlenir. Kural dışı bir adın satırı başka bir nedenle güncellenince (misafirin kalıcı olması, rol verilmesi) tetikleyici adı 20 karaktere indirip temizler; işlem kırılmaz.

### B) Geçişi çalıştırma

1. SQL Editor'de yeni sekme açıp `supabase/002_hardening.sql` dosyasının tamamını yapıştırın ve **Run**'a basın.
2. Dosya tek işlemdir (`begin … commit`): bir adım başarısız olursa hiçbir şey değişmez. Yeniden çalıştırılabilir.

Uygulama ve geçişin sırası önemsizdir. v1.3.3, geçişten önce v1.3.2'nin yerel gün korumasıyla çalışır; geçişten sonra profil satırındaki `db_version = 2` değerini görüp `get_server_day()`'i kullanmaya başlar. Geçişten sonra v1.3.2'de kalan oyuncular da kayıt yazmayı sürdürür.

### C) Uygulama sonrası doğrulama sorguları

```sql
-- 1. profiles sütun yetkileri: authenticated için UPDATE yalnızca display_name üzerinde olmalı
select table_name, column_name, privilege_type, grantee
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
  and grantee in ('anon', 'authenticated')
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

Önce kural dışı eski satırları onarın; tetikleyiciler adı ve altını kendiliğinden düzeltir. 64 KB'ı aşan kayıt (4. sorgu) elle incelenmelidir.

```sql
update public.profiles set role = role
where display_name <> btrim(display_name)
   or char_length(display_name) not between 2 and 20
   or display_name ~ '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\U000E0000-\U000E0FFF]';
update public.player_saves set gold = gold where gold not between 0 and 999999999999;
```

Ardından kısıtları tam doğrulanmış (`convalidated = true`) duruma geçirin:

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
