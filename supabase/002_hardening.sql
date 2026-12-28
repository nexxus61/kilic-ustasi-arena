-- ============================================================================
-- 002_hardening.sql — Kılıç Ustası: Arena v1.3.3 sunucu sertleştirmesi ve Faz 4 kapısı.
--
-- 001_initial_schema.sql'in üstüne uygulanır; art arda çalıştırılabilir. Tek işlemdir: bir adım
-- başarısız olursa hiçbir şey değişmez. Canlıya uygulamadan önce supabase/README.md'deki ön
-- kontrolleri çalıştır.
--
--   1. profiles: istemci yalnızca display_name yazar; 2-20 karakter, yasak karakter ve benzersizlik.
--   2. player_saves: 64 KB sınırı; gold, max_stage, snapshots ve pvpUnlocked sunucuda doğrulanır.
--   3. get_server_day(): Türkiye saatiyle bugünün tarihi.
--   4. leaderboard_entries: Faz 4 sıralama tablosu, istemciye salt okunur.
-- ============================================================================

begin;

-- ==================== 1. PROFILES ====================

-- Tablo yetkisi kaldırılınca sütun yetkileri de kalkar; ardından yalnızca display_name geri verilir.
-- "anon" de sayılır: Supabase yeni tablolarda bütün rollere bütün yetkileri kendiliğinden verir.
revoke update on public.profiles from public, anon, authenticated;
grant  update (display_name) on public.profiles to authenticated;

-- İstemci sunucunun 002'yi içerip içermediğini buradan okur (js/cloud.js → loadProfile). Olmayan bir
-- fonksiyonu çağırıp denemek, tarayıcı konsoluna engellenemeyen bir 404 hatası yazardı.
alter table public.profiles add column if not exists db_version smallint not null default 2;

-- Benzersizlik anahtarı: lower(translate(btrim(ad), E'İIı\uFE0E\uFE0F', 'iii')).
-- Yalnızca lower() yetmez: "KILIÇ" → "kiliç" olur ve "kılıç" ile çakışmazdı. Emoji varyasyon
-- seçicileri de görünmediği için anahtardan düşer.

-- Oyuncu adını kendi değiştiriyorsa kural dışı ad hatayla geri çevrilir. Ad başka bir işlemin
-- parçasıysa (yeni hesap, misafirin kalıcı olması, rol verilmesi) o işlem ad yüzünden yarıda
-- kalmamalı: ad onarılır, onarılamazsa "Savaşçı" olur. Bu, 21-24 karakterli eski adlar için de geçerlidir:
-- NOT VALID kısıt, adı değişmeyen satırın güncellenmesinde de denetlenir.
create or replace function public.validate_profile_display_name()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c_default   constant text := 'Savaşçı';
  -- Kontrol karakterleri, satır sonları, alışılmadık boşluklar, sıfır genişlikli/dolgu karakterleri,
  -- BiDi yön değiştiriciler ve etiket karakterleri. js/cloud.js → FORBIDDEN_NAME_RE ile aynıdır.
  c_forbidden constant text := '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\U000E0000-\U000E0FFF]';
  v_kept boolean := false;
  v_name text;
  v_key  text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    v_kept := new.display_name is not distinct from old.display_name;
  end if;

  -- NFC: "ç" tek karakter de olsa "c" + işaret de olsa aynı ad ve aynı uzunluk sayılır.
  v_name := normalize(coalesce(new.display_name, ''), NFC);

  if v_kept or pg_trigger_depth() > 1 then
    v_name := regexp_replace(btrim(regexp_replace(v_name, c_forbidden, '', 'g')), ' {2,}', ' ', 'g');
    v_name := btrim(left(v_name, 20));
    if char_length(v_name) < 2 then v_name := c_default; end if;
    if v_kept and v_name = old.display_name then return new; end if;
  else
    if v_name ~ c_forbidden then
      raise exception 'display_name_invalid_chars: Görünen ad satır sonu, kontrol veya görünmez karakter içeremez'
        using errcode = '22023';
    end if;
    v_name := regexp_replace(btrim(v_name), ' {2,}', ' ', 'g');
    if char_length(v_name) not between 2 and 20 then
      raise exception 'display_name_length: Görünen ad 2-20 karakter olmalı' using errcode = '22023';
    end if;
  end if;

  v_key := lower(translate(v_name, E'İIı\uFE0E\uFE0F', 'iii'));
  if v_key <> 'savaşçi' then
    -- Aynı adı aynı anda alan iki işlem sıraya girer: ikincisi birincinin sonucunu görür.
    perform pg_advisory_xact_lock(hashtextextended('display_name:' || v_key, 0));
    if (v_kept or pg_trigger_depth() > 1) and exists (
      select 1 from public.profiles p
      where lower(translate(btrim(p.display_name), E'İIı\uFE0E\uFE0F', 'iii')) = v_key and p.id <> new.id
    ) then
      v_name := c_default;
    end if;
  end if;

  new.display_name := v_name;
  return new;
end;
$$;

revoke execute on function public.validate_profile_display_name() from public, anon, authenticated;

drop trigger if exists trg_profiles_validate_display_name on public.profiles;
create trigger trg_profiles_validate_display_name
  before insert or update on public.profiles
  for each row execute function public.validate_profile_display_name();

-- NOT VALID: kural dışı eski adlar geçişi durdurmaz; satır ilk güncellendiğinde yukarıdaki tetikleyici onarır.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass and conname = 'profiles_display_name_safe'
  ) then
    alter table public.profiles add constraint profiles_display_name_safe check (
      display_name = btrim(display_name)
      and char_length(display_name) between 2 and 20
      and display_name !~ '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\U000E0000-\U000E0FFF]'
    ) not valid;
  end if;
end;
$$;

-- Boş ad ve varsayılan "Savaşçı" benzersiz olmak zorunda değildir.
create unique index if not exists profiles_display_name_lower_uniq
  on public.profiles (lower(translate(btrim(display_name), E'İIı\uFE0E\uFE0F', 'iii')))
  where display_name is not null
    and btrim(display_name) <> ''
    and lower(translate(btrim(display_name), E'İIı\uFE0E\uFE0F', 'iii')) <> 'savaşçi';

-- ==================== 2. PLAYER_SAVES ====================

-- pg_column_size diskteki (sıkıştırılmış olabilen) boyuttur; tekrarlı bir metin onu kandırır.
-- Bu yüzden metin hali de ölçülür.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.player_saves'::regclass and conname = 'player_saves_size_check'
  ) then
    alter table public.player_saves add constraint player_saves_size_check
      check (pg_column_size(save_data) < 65536 and octet_length(save_data::text) < 65536) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.player_saves'::regclass and conname = 'player_saves_gold_cap_check'
  ) then
    alter table public.player_saves add constraint player_saves_gold_cap_check
      check (gold between 0 and 999999999999) not valid;
  end if;
end;
$$;

-- Kural dışı değer kaydı reddettirmez, kırpılır: js/state.js → normalizeSave aynı sonucu verir.
-- Sayılar numeric üzerinde kırpılıp sonra çevrilir; 1e308 böylece bigint'i taşırmaz.
-- "case … when 'number'" şarttır: metin veya eksik alan sayıya çevrilmeye çalışılmaz.
create or replace function public.sanitize_player_save()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c_gold_cap  constant numeric := 999999999999; -- js/state.js → GOLD_CAP
  c_max_stage constant numeric := 200;          -- js/data.js  → MAX_STAGE
  c_forge_dmg constant numeric := 30;           -- js/data.js  → FORGE_ITEMS (dmg.max)
  c_forge_hp  constant numeric := 30;           -- js/data.js  → FORGE_ITEMS (hp.max)
  d jsonb := new.save_data;
begin
  if d is null or jsonb_typeof(d) <> 'object' then
    raise exception 'save_data_invalid: Kayıt verisi geçerli bir JSON nesnesi olmalı' using errcode = '22023';
  end if;
  -- Şişkin kayıt işlenmeden geri çevrilir.
  if pg_column_size(d) >= 65536 or octet_length(d::text) >= 65536 then
    raise exception 'player_saves_size_check: Kayıt boyutu 64 KB sınırını aşıyor' using errcode = '23514';
  end if;

  new.gold := case when jsonb_typeof(d->'gold') = 'number'
    then least(c_gold_cap, greatest(0, floor((d->'gold')::numeric))) else 0 end;
  new.max_stage := case when jsonb_typeof(d->'maxStage') = 'number'
    then least(c_max_stage, greatest(1, floor((d->'maxStage')::numeric))) else 1 end;

  -- pvpUnlocked yalnızca Gerçek Ayna zaferinden türer: mirrorKey(200, 4), değeri boolean true.
  -- coalesce şart: zafer yokken karşılaştırma NULL verir ve NULL bütün kaydı NULL yapardı.
  d := d || jsonb_build_object(
    'gold', new.gold, 'maxStage', new.max_stage,
    'pvpUnlocked', coalesce(d->'mirrorCleared'->'200_4' = 'true'::jsonb, false)
  );

  if d ? 'snapshots' then
    d := d || jsonb_build_object('snapshots', coalesce((
      select jsonb_object_agg(s.key, s.value || jsonb_build_object(
        'dmgLv', case when jsonb_typeof(s.value->'dmgLv') = 'number'
          then least(c_forge_dmg, greatest(0, floor((s.value->'dmgLv')::numeric))) else 0 end,
        'hpLv', case when jsonb_typeof(s.value->'hpLv') = 'number'
          then least(c_forge_hp, greatest(0, floor((s.value->'hpLv')::numeric))) else 0 end
      ))
      from jsonb_each(case when jsonb_typeof(d->'snapshots') = 'object' then d->'snapshots' else '{}'::jsonb end) s
      where s.key ~ '^[0-9]{1,4}$' and jsonb_typeof(s.value) = 'object'
    ), '{}'::jsonb));
  end if;

  new.save_data := d;
  new.updated_at := now(); -- sunucu saati; iyimser kilit client_updated_at'i kullanmayı sürdürür
  return new;
end;
$$;

revoke execute on function public.sanitize_player_save() from public, anon, authenticated;

drop trigger if exists trg_player_saves_sanitize on public.player_saves;
create trigger trg_player_saves_sanitize
  before insert or update on public.player_saves
  for each row execute function public.sanitize_player_save();

-- ==================== 3. SUNUCU GÜNÜ ====================
-- Günlük ödül ve görevlerin çevrimiçi tarih kaynağı. Misafirler de "authenticated" rolündedir.

create or replace function public.get_server_day()
returns text
language sql
stable
set search_path = ''
as $$
  select to_char(now() at time zone 'Europe/Istanbul', 'YYYY-MM-DD');
$$;

revoke execute on function public.get_server_day() from public, anon;
grant  execute on function public.get_server_day() to authenticated;

-- ==================== 4. FAZ 4 SIRALAMA TABLOSU ====================
-- İstemci yalnızca okur. Satırları ileride sonucu doğrulayan bir SECURITY DEFINER fonksiyonu veya Edge
-- Function yazar; "verified" bu yüzden kapalı başlar ve doğrulanmamış satır listede görünmez.

create table if not exists public.leaderboard_entries (
  id          bigint generated always as identity primary key,
  user_id     uuid        not null references auth.users (id) on delete cascade,
  season_id   text        not null default 's1' check (char_length(season_id) between 1 and 32),
  mode        text        not null default 'ranked_arena' check (mode in ('ranked_arena', 'shadow_pvp')),
  score       bigint      not null default 0 check (score >= 0),
  max_stage   integer     not null default 1 check (max_stage between 1 and 200),
  clear_ms    integer     check (clear_ms > 0),
  verified    boolean     not null default false,
  achieved_at timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, season_id, mode)
);

create index if not exists leaderboard_entries_rank_idx
  on public.leaderboard_entries (season_id, mode, score desc, max_stage desc, achieved_at asc);

alter table public.leaderboard_entries enable row level security;

revoke all   on table    public.leaderboard_entries        from public, anon, authenticated;
revoke all   on sequence public.leaderboard_entries_id_seq from public, anon, authenticated;
grant select on table    public.leaderboard_entries        to anon, authenticated;

drop policy if exists "leaderboard_entries_select_public" on public.leaderboard_entries;
create policy "leaderboard_entries_select_public" on public.leaderboard_entries
  for select to anon, authenticated using (verified);

-- API yeni sütunu ve fonksiyonu beklemeden görsün.
notify pgrst, 'reload schema';

commit;
