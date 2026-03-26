-- Supabase schema (simple mode, no RLS)
-- Goal: module/function/doc structure + separated translations from day 1.

create extension if not exists pgcrypto;

-- =============================
-- 1) Utility trigger: updated_at
-- =============================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

-- =============================
-- 2) Core hierarchy tables
-- =============================
create table if not exists public.modules (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    name text not null,
    order_index integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.functions (
    id uuid primary key default gen_random_uuid(),
    module_id uuid not null references public.modules(id) on delete cascade,
    slug text not null,
    name text not null,
    order_index integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint functions_module_slug_unique unique (module_id, slug)
);

create table if not exists public.docs (
    id uuid primary key default gen_random_uuid(),
    function_id uuid not null references public.functions(id) on delete cascade,
    order_index integer not null default 0,
    published boolean not null default false,
    cover_image_url text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    -- Needed for composite FK from doc_translations
    constraint docs_id_function_unique unique (id, function_id)
);

-- =============================
-- 3) Translation table (separated)
-- =============================
create table if not exists public.doc_translations (
    doc_id uuid not null,
    function_id uuid not null,
    locale text not null check (locale in ('vi', 'en')),
    title text not null,
    slug text not null,
    content text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint doc_translations_pk primary key (doc_id, locale),

    -- Keep function_id in translation row to enforce locale+slug uniqueness by function
    constraint doc_translations_doc_fk
        foreign key (doc_id, function_id)
        references public.docs(id, function_id)
        on delete cascade,

    -- Core requirement: unique slug per locale inside one function
    constraint doc_translations_function_locale_slug_unique
        unique (function_id, locale, slug)
);

-- =============================
-- 4) Indexes for common queries
-- =============================
create index if not exists idx_modules_order
    on public.modules(order_index, name);

create index if not exists idx_functions_module_order
    on public.functions(module_id, order_index, name);

create index if not exists idx_docs_function_published_order
    on public.docs(function_id, published, order_index);

create index if not exists idx_docs_published_true
    on public.docs(function_id, order_index)
    where published = true;

create index if not exists idx_doc_translations_locale_slug
    on public.doc_translations(locale, slug);

create index if not exists idx_doc_translations_function_locale
    on public.doc_translations(function_id, locale);

-- Optional full-text search index (Vietnamese + English)
create index if not exists idx_doc_translations_fts
    on public.doc_translations
    using gin (
        to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, ''))
    );

-- =============================
-- 5) updated_at triggers
-- =============================
drop trigger if exists trg_modules_updated_at on public.modules;
create trigger trg_modules_updated_at
before update on public.modules
for each row execute function public.set_updated_at();

drop trigger if exists trg_functions_updated_at on public.functions;
create trigger trg_functions_updated_at
before update on public.functions
for each row execute function public.set_updated_at();

drop trigger if exists trg_docs_updated_at on public.docs;
create trigger trg_docs_updated_at
before update on public.docs
for each row execute function public.set_updated_at();

drop trigger if exists trg_doc_translations_updated_at on public.doc_translations;
create trigger trg_doc_translations_updated_at
before update on public.doc_translations
for each row execute function public.set_updated_at();

-- =============================
-- 6) Fallback query function (vi/en)
-- =============================
-- Route target:
-- /docs/{module_slug}/{function_slug}/{doc_slug}?lang=vi|en
--
-- Rule:
-- 1) Try requested locale first
-- 2) If missing, fallback to other locale
-- 3) Return resolved_locale so UI can show current language source
create or replace function public.get_public_doc_by_route(
    p_module_slug text,
    p_function_slug text,
    p_doc_slug text,
    p_lang text default 'vi'
)
returns table (
    doc_id uuid,
    module_slug text,
    function_slug text,
    title text,
    slug text,
    content text,
    cover_image_url text,
    published boolean,
    resolved_locale text
)
language sql
stable
as $$
with lang_choice as (
    select
        case when p_lang = 'en' then 'en' else 'vi' end as requested_locale,
        case when p_lang = 'en' then 'vi' else 'en' end as fallback_locale
),
base as (
    select
        d.id as doc_id,
        m.slug as module_slug,
        f.slug as function_slug,
        d.cover_image_url,
        d.published,
        lc.requested_locale,
        lc.fallback_locale
    from public.modules m
    join public.functions f on f.module_id = m.id
    join public.docs d on d.function_id = f.id
    cross join lang_choice lc
    where m.slug = p_module_slug
      and f.slug = p_function_slug
      and d.published = true
)
select
    b.doc_id,
    b.module_slug,
    b.function_slug,
    coalesce(t_req.title, t_fb.title) as title,
    coalesce(t_req.slug, t_fb.slug) as slug,
    coalesce(t_req.content, t_fb.content) as content,
    b.cover_image_url,
    b.published,
    case
        when t_req.doc_id is not null then b.requested_locale
        when t_fb.doc_id is not null then b.fallback_locale
        else null
    end as resolved_locale
from base b
left join public.doc_translations t_req
    on t_req.doc_id = b.doc_id
   and t_req.locale = b.requested_locale
left join public.doc_translations t_fb
    on t_fb.doc_id = b.doc_id
   and t_fb.locale = b.fallback_locale
where (t_req.slug = p_doc_slug or t_fb.slug = p_doc_slug)
limit 1;
$$;

-- =============================
-- 7) Example insert pattern
-- =============================
-- 7.1 create doc metadata first
-- insert into public.docs(function_id, order_index, published, cover_image_url)
-- values ('<function_uuid>', 10, true, 'https://...')
-- returning id, function_id;
--
-- 7.2 then insert translations
-- insert into public.doc_translations(doc_id, function_id, locale, title, slug, content)
-- values
-- ('<doc_uuid>', '<function_uuid>', 'vi', 'Tiêu đề VI', 'tieu-de-vi', '## Nội dung...'),
-- ('<doc_uuid>', '<function_uuid>', 'en', 'Title EN', 'title-en', '## Content...');
