-- Mise en place de l'espace admin, à exécuter dans le SQL Editor du projet Supabase
-- (rôle propriétaire). Sûr à relancer : rien n'est supprimé.
--
-- AVANT : créez votre compte dans Authentication → Users (« Add user », cochez
-- « Auto Confirm User »), puis remplacez VOTRE_EMAIL ci-dessous par cette adresse.
--
-- Si le schéma n'existe pas encore (étape 1 affiche des « MANQUANT »), exécutez d'abord
-- migrations/20261013143000_create_portfolio_schema.sql, puis relancez ce fichier.

-- 1. Diagnostic : tables et colonne de traduction attendues par le site et l'admin.
select t.name as element,
  case when to_regclass('public.' || t.name) is not null then 'OK' else 'MANQUANT' end as etat
from (values ('admin_users'), ('profiles'), ('projects'), ('services'), ('experiences'), ('formations'), ('skills')) as t(name)
union all
select 'colonne projects.translations',
  case when exists (select 1 from information_schema.columns
                    where table_schema = 'public' and table_name = 'projects' and column_name = 'translations')
       then 'OK' else 'MANQUANT (le bloc 2 l''ajoute)' end
union all
select 'bucket portfolio-public',
  case when exists (select 1 from storage.buckets where id = 'portfolio-public') then 'OK' else 'MANQUANT' end;

-- 2. Colonnes de traduction (même contenu que migrations/20261118120000_add_content_translations.sql).
do $$
declare t text;
begin
  foreach t in array array['profiles', 'projects', 'services', 'experiences', 'formations'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I add column if not exists translations jsonb not null default %L::jsonb', t, '{}');
    end if;
  end loop;
end
$$;

-- 3. Donner les droits administrateur à votre compte (confirmé).
insert into public.admin_users (user_id, role, is_active)
select id, 'admin', true
from auth.users
where lower(email) = lower('VOTRE_EMAIL')
  and email_confirmed_at is not null
on conflict (user_id) do update set is_active = true;

-- 4. Vérification : doit afficher une ligne avec is_active = true.
--    Aucune ligne ? Le compte n'existe pas, l'e-mail est mal écrit ou il n'est pas confirmé.
select u.email, a.role, a.is_active
from public.admin_users a
join auth.users u on u.id = a.user_id
where lower(u.email) = lower('VOTRE_EMAIL');
