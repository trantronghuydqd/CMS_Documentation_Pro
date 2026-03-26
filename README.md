# Documentation CMS (ERP Docs)

He thong tai lieu noi bo cho ERP voi mo hinh:

- Module -> Function -> Doc
- Song ngu VI/EN (tach translation table)
- Public docs route 3 tang
- Admin CRUD docs
- Cloudinary media manager

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Supabase Postgres (query qua `pg`)
- Cloudinary (upload/list/delete)
- react-markdown + remark-gfm + rehype-raw

## Kien truc du lieu

Schema SQL da co san tai:

- `scripts/supabase-schema.sql`

Bang chinh:

- `modules`
- `functions`
- `docs`
- `doc_translations`

Trong do:

- Field khong phu thuoc ngon ngu nam o `docs`
- Noi dung ngon ngu nam o `doc_translations` (locale `vi`/`en`)
- Unique slug theo locale trong 1 function:
    - `unique(function_id, locale, slug)`

## Route hien tai

- `/` Landing
- `/docs` Redirect vao doc dau tien da publish
- `/docs/[module]/[function]/[slug]?lang=vi|en` Chi tiet docs
- `/admin` Danh sach docs
- `/admin/create` Tao docs
- `/admin/edit/[id]` Sua docs
- `/admin/media` Quan ly Cloudinary media
- `/api/public/tree` Sidebar tree public
- `/api/public/doc` Lay doc theo route + fallback lang
- `/api/admin/catalog` Catalog module/function cho admin form
- `/api/admin/docs` GET list / POST create
- `/api/admin/docs/[id]` GET detail / PUT update / DELETE
- `/api/upload` Upload image signed
- `/api/media` List/Delete image Cloudinary

## Cai dat local

1. Cai dependency

```bash
npm install
```

2. Tao `.env.local` tu `.env.example`

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

3. Dien bien moi truong (Supabase + Cloudinary)

4. Chay dev

```bash
npm run dev
```

5. Build kiem tra

```bash
npm run build
```

## Seed

1. Mo Supabase SQL Editor

2. Paste noi dung file `scripts/seed-erp-sample.sql` va Run

## Bien moi truong

### Supabase Postgres

- `SUPABASE_DB_URL`
- `SUPABASE_DB_USERNAME`
- `SUPABASE_DB_PASSWORD`

### Cloudinary

- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Luu y van hanh

- Ban hien tai de o mode don gian, chua bat RLS.
- Admin CRUD hien khong buoc auth (de day data nhanh).
- Nen them auth + RLS o phase tiep theo khi du lieu on dinh.
