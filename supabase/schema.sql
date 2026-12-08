-- Pokreni jednom u Supabase SQL Editoru, ako tablica notes jos ne postoji.

-- 1. Izrada tablice za biljeske
create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id),
  content text not null
);

-- 2. Ukljucivanje sigurnosti na razini redaka
alter table notes enable row level security;

-- 3. Dozvole za prijavljene korisnike
grant select, insert, update, delete
on notes to authenticated;

-- 4. Pristup samo vlastitim biljeskama
create policy "Samo vlastite biljeske"
on notes
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
