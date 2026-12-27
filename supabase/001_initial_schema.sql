-- ============================================================================
-- 001_initial_schema.sql — Kılıç Ustası: Arena hesap ve bulut kayıt şeması.
--
-- REFERANS DOKÜMANDIR. Canlı projede bu yapı zaten kurulu; dosyayı canlıda ÇALIŞTIRMA.
-- Boş bir Supabase projesine (ör. test ortamı) SQL Editor'den tek seferde uygulanabilir.
--
-- Kaynağı: canlı SQL'in kopyası değildir. 27.12.2026'da canlı API'nin davranışına bakılarak
-- yeniden yazıldı.
--   API'den doğrulananlar: tablo ve sütun adları/tipleri; varsayılan ad ("Savaşçı") ve rol ("player");
--     sayı ve jsonb kısıtları; satır yokken yeni kullanıcıya yalnızca profil açılması; misafir kalıcı
--     olunca is_anonymous'un güncellenmesi; delete_own_account'un anon role kapalı olması ve silmenin
--     profil ile kaydı da kaldırması; player_saves.updated_at'in güncellemede kendiliğinden yenilenmemesi.
--   API'den GÖRÜLEMEYENLER: politika ve kısıt adları, fonksiyon gövdeleri, görünen adın kesin üst sınırı
--     (24 kabul, 32 ret), rol listesi, rol değişikliğinin hata mı verdiği yoksa sessizce mi yok sayıldığı.
-- Canlıyla karşılaştırmak için dosyanın sonundaki salt okunur sorguları kullan; fark varsa canlı geçerlidir,
-- bu dosyayı düzelt.
-- ============================================================================

-- ==================== TABLOLAR ====================

create table public.profiles (
  id           uuid        primary key references auth.users (id) on delete cascade,
  display_name text        not null default 'Savaşçı' check (char_length(display_name) between 2 and 24),
  role         text        not null default 'player' check (role in ('player', 'admin')),
  is_anonymous boolean     not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Kullanıcı başına tek kayıt. save_data, js/state.js'teki normalizeSave() şemasıdır; diğer sütunlar
-- aynı kayıttan kopyalanır. client_updated_at kaydın cihazdaki damgasıdır ve istemci güncellerken
-- "buluttaki hâlâ bildiğim kopya mı?" denetimi için kullanır (js/cloud.js → write).
create table public.player_saves (
  user_id           uuid        primary key references auth.users (id) on delete cascade,
  save_data         jsonb       not null check (jsonb_typeof(save_data) = 'object'),
  schema_version    integer     not null default 3,
  max_stage         integer     not null default 1 check (max_stage between 1 and 200),
  gold              bigint      not null default 0 check (gold >= 0),
  client_updated_at timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ==================== SATIR GÜVENLİĞİ (RLS) ====================
-- Herkes yalnızca kendi satırını görür ve değiştirir. Misafirler de "authenticated" rolündedir.
-- Profil ekleme/silme politikası bilerek yoktur: satırı tetikleyici açar, hesap silme kaldırır.

alter table public.profiles     enable row level security;
alter table public.player_saves enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "player_saves_select_own" on public.player_saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "player_saves_insert_own" on public.player_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "player_saves_update_own" on public.player_saves
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, update         on public.profiles     to authenticated;
grant select, insert, update on public.player_saves to authenticated;

-- ==================== ROL KORUMASI ====================
-- Admin yetkisinin asıl dayanağı burasıdır: oyuncu kendi profilini güncelleyebilir ama rolünü değiştiremez.
-- Rol yalnızca SQL Editor'den (veya service_role ile) verilir:
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'ADMIN_E_POSTASI');

create function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and current_user in ('anon', 'authenticated') then
    raise exception 'Rol yalnızca sunucu tarafında değiştirilebilir' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ==================== KULLANICI TETİKLEYİCİLERİ ====================

-- Yeni kullanıcı (misafir, e-posta veya Google) → profil satırı.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, is_anonymous)
  values (new.id, coalesce(new.is_anonymous, false))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Misafir hesap e-posta/Google ile kalıcı oldu → kimlik ve kayıt aynı kalır, yalnızca işaret güncellenir.
create function public.handle_user_upgrade()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set is_anonymous = coalesce(new.is_anonymous, false), updated_at = now()
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_upgraded
  after update of is_anonymous on auth.users
  for each row when (old.is_anonymous is distinct from new.is_anonymous)
  execute function public.handle_user_upgrade();

revoke execute on function public.protect_profile_role() from public, anon, authenticated;
revoke execute on function public.handle_new_user()      from public, anon, authenticated;
revoke execute on function public.handle_user_upgrade()  from public, anon, authenticated;

-- ==================== HESAP SİLME ====================
-- Oyundaki "Hesabı Kalıcı Sil". Yalnızca çağıranın kendi hesabını siler; profil ve kayıt cascade ile gider.

create function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Oturum gerekli' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant  execute on function public.delete_own_account() to authenticated;

-- ==================== CANLIYLA KARŞILAŞTIRMA (salt okunur) ====================
-- SQL Editor'de tek tek çalıştır:
--
-- select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public';
-- select conrelid::regclass, conname, pg_get_constraintdef(oid) from pg_constraint
--   where connamespace = 'public'::regnamespace;
-- select p.proname, pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace;
-- select tgrelid::regclass, tgname, pg_get_triggerdef(oid) from pg_trigger
--   where not tgisinternal and tgrelid in ('auth.users'::regclass, 'public.profiles'::regclass, 'public.player_saves'::regclass);
