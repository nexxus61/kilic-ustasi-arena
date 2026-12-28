-- ============================================================================
-- 002_hardening.sql — Kılıç Ustası: Arena v1.3.3 sunucu sertleştirmesi ve Faz 4 kapısı.
--
-- İdempotent geçiş dosyasıdır: 001_initial_schema.sql üzerine bir veya birden fazla
-- kez güvenle uygulanabilir. Canlıya uygulamadan önce ön kontrol ve doğrulama adımları
-- için supabase/README.md dosyasına bakın.
--
-- Kapsam:
--   1. profiles: sütun bazlı UPDATE yetkisi (yalnızca display_name), 2-20 karakter ve
--      yasak karakter (kontrol/satır sonu/görünmez/BiDi) CHECK + tetikleyici doğrulaması,
--      varsayılan 'Savaşçı' hariç case-insensitive benzersiz kısmi indeks.
--   2. player_saves: 64 KB boyut sınırı (pg_column_size + octet_length), gold/max_stage
--      türetme ve kırpma, snapshots.dmgLv/hpLv (0..30) kırpma, pvpUnlocked zorlaması,
--      sunucu updated_at = now().
--   3. get_server_day() SQL RPC: Türkiye saati (Europe/Istanbul) bazlı YYYY-MM-DD.
--   4. leaderboard_entries: Faz 4 sıralama/PvP hazırlık tablosu (istemciye salt okunur).
-- ============================================================================

-- ==================== 1. PROFILES SÜTUN YETKİLERİ VE GÖRÜNEN AD ====================

-- İstemci (authenticated) is_anonymous, role, created_at ve updated_at sütunlarını
-- API üzerinden değiştiremesin; yalnızca display_name güncellenebilir.
revoke update on public.profiles from authenticated;
grant  update (display_name) on public.profiles to authenticated;

-- Görünen ad doğrulaması ve temizliği (BEFORE INSERT OR UPDATE).
-- Not: auth.users üzerindeki handle_new_user() tetikleyicisinden (pg_trigger_depth() > 1)
-- gelen INSERT çağrılarında (ör. canlı OAuth meta verisi) geçersiz veya çakışan bir ad
-- gelirse yeni hesap kaydı kırılmasın diye varsayılan 'Savaşçı' adına düşer.
create or replace function public.validate_profile_display_name()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- C0/C1 kontrol karakterleri ve satır sonları, egzotik boşluklar (NBSP vb.),
  -- sıfır genişlikli/görünmez dolgu karakterleri ve Unicode BiDi yön değiştiriciler.
  c_forbidden constant text := '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202E\u202F\u205F\u2060-\u206F\u2800\u3000\u3164\uFEFF\uFFA0]';
  v_clean text;
  v_from_auth_trigger boolean;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    -- Yalnızca display_name değiştiğinde ad denetimi yap (ör. misafir yükseltmede is_anonymous değişimi).
    if new.display_name is not distinct from old.display_name then
      return new;
    end if;
  end if;

  v_from_auth_trigger := (tg_op = 'INSERT' and pg_trigger_depth() > 1);

  if new.display_name is null or new.display_name ~ c_forbidden then
    if v_from_auth_trigger then
      new.display_name := 'Savaşçı';
      return new;
    end if;
    raise exception 'display_name_invalid_chars: Görünen ad satır sonu, kontrol veya görünmez karakter içeremez'
      using errcode = '22023';
  end if;

  v_clean := regexp_replace(btrim(new.display_name), ' {2,}', ' ', 'g');

  if char_length(v_clean) < 2 or char_length(v_clean) > 20 then
    if v_from_auth_trigger then
      new.display_name := 'Savaşçı';
      return new;
    end if;
    raise exception 'display_name_length: Görünen ad 2-20 karakter olmalı'
      using errcode = '22023';
  end if;

  if v_from_auth_trigger
     and lower(v_clean) <> 'savaşçı'
     and exists (
       select 1 from public.profiles p
       where lower(p.display_name) = lower(v_clean)
         and p.id <> new.id
     ) then
    new.display_name := 'Savaşçı';
    return new;
  end if;

  new.display_name := v_clean;
  return new;
end;
$$;

revoke execute on function public.validate_profile_display_name() from public, anon, authenticated;

drop trigger if exists trg_profiles_validate_display_name on public.profiles;
create trigger trg_profiles_validate_display_name
  before insert or update on public.profiles
  for each row execute function public.validate_profile_display_name();

-- NOT VALID: eski 21-24 karakterli kayıtlar geçişi yarıda kesmez; tüm yeni INSERT/UPDATE
-- işlemlerinde anında zorunludur. Temizlik sonrası VALIDATE CONSTRAINT çalıştırılır.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_display_name_safe'
  ) then
    alter table public.profiles
      add constraint profiles_display_name_safe
      check (
        display_name = btrim(display_name)
        and char_length(display_name) between 2 and 20
        and display_name !~ '[\u0001-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202E\u202F\u205F\u2060-\u206F\u2800\u3000\u3164\uFEFF\uFFA0]'
      ) not valid;
  end if;
end;
$$;

-- Boş/NULL ve varsayılan 'Savaşçı' hariç büyük/küçük harf duyarsız benzersiz ad indeksi.
create unique index if not exists profiles_display_name_lower_uniq
  on public.profiles (lower(display_name))
  where display_name is not null
    and btrim(display_name) <> ''
    and lower(btrim(display_name)) <> 'savaşçı';

-- ==================== 2. PLAYER_SAVES BOYUT SINIRI VE SUNUCU DOĞRULAMASI ====================

-- TOAST sıkıştırmasına karşı hem pg_column_size hem sıkıştırılmamış UTF-8 metin boyutu denetlenir.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.player_saves'::regclass
      and conname = 'player_saves_size_check'
  ) then
    alter table public.player_saves
      add constraint player_saves_size_check
      check (
        pg_column_size(save_data) < 65536
        and octet_length(save_data::text) < 65536
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.player_saves'::regclass
      and conname = 'player_saves_gold_cap_check'
  ) then
    alter table public.player_saves
      add constraint player_saves_gold_cap_check
      check (gold between 0 and 999999999999) not valid;
  end if;
end;
$$;

-- Kayıt verisini sunucuda doğrular ve kırpar:
--   - gold (0..999999999999) ve max_stage (1..200) yalnızca save_data JSON'undan türetilir.
--   - snapshots içindeki dmgLv ve hpLv, js/data.js → FORGE_ITEMS tavanlarına (30, 30) kırpılır.
--   - pvpUnlocked yalnızca mirrorCleared['200_4'] boolean true ise true olur.
--   - updated_at istemci saatine bırakılmaz, sunucu now() atanır.
create or replace function public.sanitize_player_save()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c_size_limit     constant integer := 65536;
  c_gold_cap       constant bigint  := 999999999999; -- js/state.js → GOLD_CAP
  c_max_stage      constant integer := 200;          -- js/data.js  → MAX_STAGE
  c_forge_dmg_max  constant integer := 30;           -- js/data.js  → FORGE_ITEMS (dmg.max)
  c_forge_hp_max   constant integer := 30;           -- js/data.js  → FORGE_ITEMS (hp.max)

  v_num       numeric;
  v_gold      bigint  := 0;
  v_max_stage integer := 1;
  v_pvp       boolean := false;

  v_snaps_in  jsonb;
  v_snaps_out jsonb := '{}'::jsonb;
  v_key       text;
  v_val       jsonb;
  v_dmg_lv    integer;
  v_hp_lv     integer;
  v_entry     jsonb;
begin
  if new.save_data is null or jsonb_typeof(new.save_data) <> 'object' then
    raise exception 'save_data_invalid: Kayıt verisi geçerli bir JSON nesnesi olmalı'
      using errcode = '22023';
  end if;

  -- Aşırı büyük yükü döngülere girmeden önce reddet.
  if pg_column_size(new.save_data) >= c_size_limit
     or octet_length(new.save_data::text) >= c_size_limit then
    raise exception 'player_saves_size_check: Kayıt boyutu 64 KB sınırını aşıyor'
      using errcode = '23514';
  end if;

  -- gold: önce jsonb_typeof = 'number', sonra numeric üzerinde clamp, en son bigint'e çevrim (1e308 taşmasına karşı).
  if jsonb_typeof(new.save_data->'gold') = 'number' then
    begin
      v_num := (new.save_data->'gold' #>> '{}')::numeric;
      v_gold := least(c_gold_cap::numeric, greatest(0::numeric, floor(v_num)))::bigint;
    exception when numeric_value_out_of_range or invalid_text_representation then
      v_gold := 0;
    end;
  end if;
  new.gold := v_gold;
  new.save_data := jsonb_set(new.save_data, '{gold}', to_jsonb(v_gold), true);

  -- max_stage: 1..200
  if jsonb_typeof(new.save_data->'maxStage') = 'number' then
    begin
      v_num := (new.save_data->'maxStage' #>> '{}')::numeric;
      v_max_stage := least(c_max_stage::numeric, greatest(1::numeric, floor(v_num)))::integer;
    exception when numeric_value_out_of_range or invalid_text_representation then
      v_max_stage := 1;
    end;
  end if;
  new.max_stage := v_max_stage;
  new.save_data := jsonb_set(new.save_data, '{maxStage}', to_jsonb(v_max_stage), true);

  -- snapshots: dmgLv ve hpLv gerçek demirci üst sınırlarıyla (0..30) kırpılır.
  if new.save_data ? 'snapshots' then
    v_snaps_in := new.save_data->'snapshots';
    if jsonb_typeof(v_snaps_in) = 'object' then
      for v_key, v_val in select key, value from jsonb_each(v_snaps_in) loop
        if v_key ~ '^\d{1,4}$' and jsonb_typeof(v_val) = 'object' then
          v_dmg_lv := 0;
          if jsonb_typeof(v_val->'dmgLv') = 'number' then
            begin
              v_num := (v_val->'dmgLv' #>> '{}')::numeric;
              v_dmg_lv := least(c_forge_dmg_max::numeric, greatest(0::numeric, floor(v_num)))::integer;
            exception when numeric_value_out_of_range or invalid_text_representation then
              v_dmg_lv := 0;
            end;
          end if;

          v_hp_lv := 0;
          if jsonb_typeof(v_val->'hpLv') = 'number' then
            begin
              v_num := (v_val->'hpLv' #>> '{}')::numeric;
              v_hp_lv := least(c_forge_hp_max::numeric, greatest(0::numeric, floor(v_num)))::integer;
            exception when numeric_value_out_of_range or invalid_text_representation then
              v_hp_lv := 0;
            end;
          end if;

          v_entry := jsonb_set(
            jsonb_set(v_val, '{dmgLv}', to_jsonb(v_dmg_lv), true),
            '{hpLv}', to_jsonb(v_hp_lv), true
          );
          v_snaps_out := jsonb_set(v_snaps_out, array[v_key], v_entry, true);
        end if;
      end loop;
    end if;
    new.save_data := jsonb_set(new.save_data, '{snapshots}', v_snaps_out, true);
  end if;

  -- pvpUnlocked: js/state.js ve js/game.js'te mirrorCleared['200_4'] boolean true olarak saklanır.
  v_pvp := (
    jsonb_typeof(new.save_data->'mirrorCleared') = 'object'
    and new.save_data->'mirrorCleared'->'200_4' = 'true'::jsonb
  );
  new.save_data := jsonb_set(new.save_data, '{pvpUnlocked}', to_jsonb(v_pvp), true);

  -- Sunucu saati: istemci saatinden bağımsız güncellenir (client_updated_at iyimser kilidi korunur).
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.sanitize_player_save() from public, anon, authenticated;

drop trigger if exists trg_player_saves_sanitize on public.player_saves;
create trigger trg_player_saves_sanitize
  before insert or update on public.player_saves
  for each row execute function public.sanitize_player_save();

-- ==================== 3. SUNUCU GÜNÜ RPC'Sİ ====================
-- Çevrimiçi istemcide günlük ödül ve günlük görev tarihinin sunucu kaynağı (Türkiye saati).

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

-- ==================== 4. FAZ 4 SIRALAMA / PVP HAZIRLIK KATMANI ====================
-- İstemci doğrudan INSERT / UPDATE / DELETE yapamaz: RLS açık, yazma yetkisi ve yazma politikası
-- tamamen kapalıdır. Yalnızca gelecekteki SECURITY DEFINER RPC veya Edge Function yazabilir.

create table if not exists public.leaderboard_entries (
  id          bigint generated always as identity primary key,
  user_id     uuid        not null references auth.users (id) on delete cascade,
  season_id   text        not null default 's1' check (char_length(season_id) between 1 and 32),
  mode        text        not null default 'ranked_arena' check (mode in ('ranked_arena', 'shadow_pvp')),
  score       bigint      not null default 0 check (score >= 0),
  max_stage   integer     not null default 1 check (max_stage between 1 and 200),
  clear_ms    integer     check (clear_ms is null or clear_ms > 0),
  verified    boolean     not null default true,
  achieved_at timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, season_id, mode)
);

create index if not exists leaderboard_entries_rank_idx
  on public.leaderboard_entries (season_id, mode, score desc, max_stage desc, achieved_at asc);

alter table public.leaderboard_entries enable row level security;

revoke all   on table public.leaderboard_entries from public, anon, authenticated;
grant select on table public.leaderboard_entries to anon, authenticated;

drop policy if exists "leaderboard_entries_select_public" on public.leaderboard_entries;
create policy "leaderboard_entries_select_public" on public.leaderboard_entries
  for select to anon, authenticated
  using (verified = true);
