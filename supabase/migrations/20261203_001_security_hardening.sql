-- Applied to production Supabase by Central Commander on 2026-12-03.
-- Purpose: close privilege-escalation / self-approval / open-storage holes.

-- 1) Block role/id changes on profiles for non-admins (auth.uid() is null for service role / SQL editor → allowed)
create or replace function public.protect_profile_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and (new.role is distinct from old.role or new.id is distinct from old.id)
     and coalesce((select p.role from public.profiles p where p.id = auth.uid()), '') <> 'admin' then
    raise exception 'Changing role or id is not allowed';
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role before update on public.profiles for each row execute function public.protect_profile_role();

-- 2) Users cannot insert themselves as admin
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id and coalesce(role, 'user') <> 'admin');

-- 3) Comments: non-admins cannot change status/ownership on update; inserts forced to pending + own user_id
create or replace function public.protect_comment_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and (new.status is distinct from old.status or new.user_id is distinct from old.user_id or new.product_id is distinct from old.product_id)
     and coalesce((select p.role from public.profiles p where p.id = auth.uid()), '') <> 'admin' then
    raise exception 'Not allowed to change comment status or ownership';
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_comment_fields on public.comments;
create trigger trg_protect_comment_fields before update on public.comments for each row execute function public.protect_comment_fields();

create or replace function public.force_comment_pending() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and coalesce((select p.role from public.profiles p where p.id = auth.uid()), '') <> 'admin' then
    new.status := 'pending';
    new.user_id := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists trg_force_comment_pending on public.comments;
create trigger trg_force_comment_pending before insert on public.comments for each row execute function public.force_comment_pending();

-- 4) Storage: product-images → public read, admin-only write
drop policy if exists "Public Uploads 16wiy3a_0" on storage.objects;
drop policy if exists "Public Deletes 16wiy3a_1" on storage.objects;
drop policy if exists "Public Deletes 16wiy3a_0" on storage.objects;
create policy "Public can read product-images" on storage.objects for select using (bucket_id = 'product-images');
create policy "Admins can upload product-images" on storage.objects for insert with check (bucket_id = 'product-images' and (select p.role from public.profiles p where p.id = auth.uid()) = 'admin');
create policy "Admins can update product-images" on storage.objects for update using (bucket_id = 'product-images' and (select p.role from public.profiles p where p.id = auth.uid()) = 'admin');
create policy "Admins can delete product-images" on storage.objects for delete using (bucket_id = 'product-images' and (select p.role from public.profiles p where p.id = auth.uid()) = 'admin');

-- 5) orders.status default was the literal '''pending''' (with quote characters)
alter table public.orders alter column status set default 'pending';
update public.orders set status = 'pending' where status = '''pending''';

-- 6) cart_items: one row per (user, variant)
alter table public.cart_items add constraint cart_items_user_variant_key unique (user_id, variant_id);
