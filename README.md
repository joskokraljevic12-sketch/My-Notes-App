# My Notes

React Native aplikacija izrađena pomoću Expo-a i Supabasea. Omogućuje registraciju i prijavu e-mailom i lozinkom, prijavu putem Google računa, spremanje i prikaz osobnih bilješki te prebacivanje između svijetle i tamne teme.

## Tehnologije
- React Native i Expo SDK 54
- TypeScript
- Supabase Auth i PostgreSQL
- Google OAuth

## Preduvjeti
- Node.js i npm
- Supabase projekt
- Google OAuth aplikacija konfigurirana u Google Cloud Consoleu (za Google prijavu)

## Instalacija
U glavnoj mapi projekta pokreni:
```bash
npm install
```

## Supabase konfiguracija
1. Izradi projekt na https://supabase.com/dashboard.
2. U SQL Editoru pokreni sadržaj datoteke `supabase/schema.sql`.
3. Pronađi Project URL i Publishable key u postavkama projekta.
4. Kopiraj `.env.example` u novu datoteku `.env` u glavnoj mapi i upiši svoje vrijednosti:
```env
EXPO_PUBLIC_SUPABASE_URL=https://TVOJ-PROJEKT.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=tvoj_publishable_key
```
5. U Supabase Authentication uključi Email provider.
6. Za Google prijavu uključi Google provider i postavi OAuth Client ID i Client Secret iz Google Cloud Consolea. Kao autorizirani redirect URI koristi Supabase callback URL prikazan u postavkama Google providera.
7. U Supabase Authentication → URL Configuration dodaj lokalni URL aplikacije i odgovarajuće redirect URL-ove.

Koristi samo javni Supabase Publishable key u klijentskoj aplikaciji. Nikada ne stavljaj Secret ili service_role ključ u aplikaciju. Datoteka `.env` nije uključena u repozitorij.

## Pokretanje
```bash
npx expo start
```
Za web:
```bash
npx expo start --web
```

## Funkcionalnosti
- Registracija korisnika e-mailom i lozinkom
- Prijava e-mailom i lozinkom
- Prijava putem Google računa
- Spremanje bilješki u Supabase bazu
- Prikaz bilješki prijavljenog korisnika
- Odjava
- Prebacivanje između svijetle i tamne teme

## Struktura projekta
- `src/app/index.tsx` – glavni zaslon, autentifikacija i bilješke
- `src/app/_layout.tsx` – Expo Router raspored
- `lib/supabase.ts` – Supabase klijent
- `supabase/schema.sql` – SQL struktura baze i RLS pravila
- `.env.example` – predložak konfiguracije
