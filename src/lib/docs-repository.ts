import "server-only";

import { PoolClient } from "pg";
import { getDbPool } from "@/lib/supabase-db";
import {
    AdminCatalog,
    AdminDocInput,
    AdminDocRecord,
    AdminFunctionInput,
    AdminFunctionRecord,
    AdminModuleInput,
    AdminModuleRecord,
    PublicDocDetail,
    PublicModuleNode,
    SupportedLanguage,
} from "@/types/docs";

type LangPair = {
    requested: SupportedLanguage;
    fallback: SupportedLanguage;
};

function toLangPair(lang?: string | null): LangPair {
    const requested: SupportedLanguage = lang === "en" ? "en" : "vi";
    return {
        requested,
        fallback: requested === "vi" ? "en" : "vi",
    };
}

function sanitizeSlug(value: string) {
    return value.trim().toLowerCase();
}

function toIso(value: unknown) {
    if (value instanceof Date) return value.toISOString();
    return undefined;
}

function buildRoute(moduleSlug: string, functionSlug: string, docSlug: string) {
    return `/docs/${moduleSlug}/${functionSlug}/${docSlug}`;
}

function assertRequired(value: string, field: string) {
    if (!value.trim()) {
        throw new Error(`Missing required field: ${field}`);
    }
}

function validateInput(input: AdminDocInput) {
    assertRequired(input.moduleSlug, "moduleSlug");
    assertRequired(input.moduleName, "moduleName");
    assertRequired(input.functionSlug, "functionSlug");
    assertRequired(input.functionName, "functionName");
    assertRequired(input.title.vi, "title.vi");
    assertRequired(input.slug.vi, "slug.vi");
    assertRequired(input.content.vi, "content.vi");

    if (input.published) {
        assertRequired(input.title.en, "title.en");
        assertRequired(input.slug.en, "slug.en");
        assertRequired(input.content.en, "content.en");
    }
}

async function withTransaction<T>(run: (client: PoolClient) => Promise<T>) {
    const pool = getDbPool();
    const client = await pool.connect();

    try {
        await client.query("begin");
        const result = await run(client);
        await client.query("commit");
        return result;
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

async function upsertModule(client: PoolClient, slug: string, name: string) {
    const normalizedSlug = sanitizeSlug(slug);
    const normalizedName = name.trim();

    const result = await client.query<{ id: string }>(
        `
        insert into public.modules(slug, name)
        values ($1, $2)
        on conflict (slug)
        do update set name = excluded.name
        returning id
        `,
        [normalizedSlug, normalizedName],
    );

    return result.rows[0].id;
}

async function upsertFunction(
    client: PoolClient,
    moduleId: string,
    slug: string,
    name: string,
) {
    const normalizedSlug = sanitizeSlug(slug);
    const normalizedName = name.trim();

    const result = await client.query<{ id: string }>(
        `
        insert into public.functions(module_id, slug, name)
        values ($1, $2, $3)
        on conflict (module_id, slug)
        do update set name = excluded.name
        returning id
        `,
        [moduleId, normalizedSlug, normalizedName],
    );

    return result.rows[0].id;
}

async function upsertTranslation(
    client: PoolClient,
    params: {
        docId: string;
        functionId: string;
        locale: SupportedLanguage;
        title: string;
        slug: string;
        content: string;
    },
) {
    await client.query(
        `
        insert into public.doc_translations(doc_id, function_id, locale, title, slug, content)
        values ($1, $2, $3, $4, $5, $6)
        on conflict (doc_id, locale)
        do update
        set
            function_id = excluded.function_id,
            title = excluded.title,
            slug = excluded.slug,
            content = excluded.content,
            updated_at = now()
        `,
        [
            params.docId,
            params.functionId,
            params.locale,
            params.title.trim(),
            sanitizeSlug(params.slug),
            params.content,
        ],
    );
}

export async function getPublicTree(
    lang?: string | null,
): Promise<PublicModuleNode[]> {
    const pair = toLangPair(lang);
    const pool = getDbPool();

    const result = await pool.query<{
        module_id: string;
        module_name: string;
        module_slug: string;
        module_order: number;
        function_id: string;
        function_name: string;
        function_slug: string;
        function_order: number;
        doc_id: string;
        doc_order: number;
        title: string;
        slug: string;
        vi_slug: string | null;
        en_slug: string | null;
        resolved_locale: SupportedLanguage;
    }>(
        `
        select
            m.id as module_id,
            m.name as module_name,
            m.slug as module_slug,
            m.order_index as module_order,
            f.id as function_id,
            f.name as function_name,
            f.slug as function_slug,
            f.order_index as function_order,
            d.id as doc_id,
            d.order_index as doc_order,
            coalesce(t_req.title, t_fb.title) as title,
            coalesce(t_req.slug, t_fb.slug) as slug,
            t_vi.slug as vi_slug,
            t_en.slug as en_slug,
            case
                when t_req.doc_id is not null then $1
                else $2
            end as resolved_locale
        from public.modules m
        join public.functions f on f.module_id = m.id
        join public.docs d on d.function_id = f.id
        left join public.doc_translations t_req
            on t_req.doc_id = d.id
           and t_req.locale = $1
        left join public.doc_translations t_fb
            on t_fb.doc_id = d.id
           and t_fb.locale = $2
        left join public.doc_translations t_vi
            on t_vi.doc_id = d.id
           and t_vi.locale = 'vi'
        left join public.doc_translations t_en
            on t_en.doc_id = d.id
           and t_en.locale = 'en'
        where d.published = true
          and (t_req.doc_id is not null or t_fb.doc_id is not null)
          and coalesce(t_req.slug, t_fb.slug) <> ''
        order by
            m.order_index,
            m.name,
            f.order_index,
            f.name,
            d.order_index,
            coalesce(t_req.title, t_fb.title)
        `,
        [pair.requested, pair.fallback],
    );

    const modules = new Map<string, PublicModuleNode>();

    for (const row of result.rows) {
        const routeByLang = {
            vi: buildRoute(
                row.module_slug,
                row.function_slug,
                row.vi_slug || row.slug,
            ),
            en: buildRoute(
                row.module_slug,
                row.function_slug,
                row.en_slug || row.slug,
            ),
        };

        if (!modules.has(row.module_id)) {
            modules.set(row.module_id, {
                id: row.module_id,
                name: row.module_name,
                slug: row.module_slug,
                orderIndex: row.module_order,
                functions: [],
            });
        }

        const moduleNode = modules.get(row.module_id)!;
        let fnNode = moduleNode.functions.find(
            (item) => item.id === row.function_id,
        );

        if (!fnNode) {
            fnNode = {
                id: row.function_id,
                name: row.function_name,
                slug: row.function_slug,
                orderIndex: row.function_order,
                docs: [],
            };
            moduleNode.functions.push(fnNode);
        }

        fnNode.docs.push({
            id: row.doc_id,
            title: row.title,
            slug: row.slug,
            route: pair.requested === "vi" ? routeByLang.vi : routeByLang.en,
            routeByLang,
            resolvedLocale: row.resolved_locale,
            orderIndex: row.doc_order,
        });
    }

    return [...modules.values()];
}

export async function getPublicDocByRoute(
    moduleSlug: string,
    functionSlug: string,
    docSlug: string,
    lang?: string | null,
): Promise<PublicDocDetail | null> {
    const pair = toLangPair(lang);
    const pool = getDbPool();

    const detail = await pool.query<{
        doc_id: string;
        module_slug: string;
        function_slug: string;
        title: string;
        slug: string;
        content: string;
        cover_image_url: string;
        published: boolean;
        resolved_locale: SupportedLanguage;
    }>(
        `
        select *
        from public.get_public_doc_by_route($1, $2, $3, $4)
        `,
        [
            sanitizeSlug(moduleSlug),
            sanitizeSlug(functionSlug),
            sanitizeSlug(docSlug),
            pair.requested,
        ],
    );

    if (!detail.rows[0]) return null;
    const row = detail.rows[0];

    const translationRows = await pool.query<{
        locale: SupportedLanguage;
        slug: string;
    }>(
        `
        select locale, slug
        from public.doc_translations
        where doc_id = $1
          and locale in ('vi', 'en')
        `,
        [row.doc_id],
    );

    const viSlug =
        translationRows.rows.find((item) => item.locale === "vi")?.slug ||
        row.slug;
    const enSlug =
        translationRows.rows.find((item) => item.locale === "en")?.slug ||
        row.slug;

    return {
        docId: row.doc_id,
        moduleSlug: row.module_slug,
        functionSlug: row.function_slug,
        title: row.title,
        slug: row.slug,
        content: row.content,
        coverImageUrl: row.cover_image_url,
        published: row.published,
        resolvedLocale: row.resolved_locale,
        routeByLang: {
            vi: buildRoute(row.module_slug, row.function_slug, viSlug),
            en: buildRoute(row.module_slug, row.function_slug, enSlug),
        },
    };
}

export async function getAdminCatalog(): Promise<AdminCatalog> {
    const pool = getDbPool();

    const [modulesRes, functionsRes] = await Promise.all([
        pool.query<{
            id: string;
            slug: string;
            name: string;
            order_index: number;
        }>(
            `
            select id, slug, name, order_index
            from public.modules
            order by order_index, name
            `,
        ),
        pool.query<{
            id: string;
            module_id: string;
            slug: string;
            name: string;
            order_index: number;
        }>(
            `
            select id, module_id, slug, name, order_index
            from public.functions
            order by order_index, name
            `,
        ),
    ]);

    return {
        modules: modulesRes.rows.map((item) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            orderIndex: item.order_index,
        })),
        functions: functionsRes.rows.map((item) => ({
            id: item.id,
            moduleId: item.module_id,
            slug: item.slug,
            name: item.name,
            orderIndex: item.order_index,
        })),
    };
}

export async function getAdminDocs(): Promise<AdminDocRecord[]> {
    const pool = getDbPool();

    const result = await pool.query<{
        id: string;
        module_id: string;
        module_name: string;
        module_slug: string;
        function_id: string;
        function_name: string;
        function_slug: string;
        order_index: number;
        published: boolean;
        cover_image_url: string;
        vi_title: string | null;
        vi_slug: string | null;
        vi_content: string | null;
        en_title: string | null;
        en_slug: string | null;
        en_content: string | null;
        created_at: Date | null;
        updated_at: Date | null;
    }>(
        `
        select
            d.id,
            m.id as module_id,
            m.name as module_name,
            m.slug as module_slug,
            f.id as function_id,
            f.name as function_name,
            f.slug as function_slug,
            d.order_index,
            d.published,
            d.cover_image_url,
            t_vi.title as vi_title,
            t_vi.slug as vi_slug,
            t_vi.content as vi_content,
            t_en.title as en_title,
            t_en.slug as en_slug,
            t_en.content as en_content,
            d.created_at,
            d.updated_at
        from public.docs d
        join public.functions f on f.id = d.function_id
        join public.modules m on m.id = f.module_id
        left join public.doc_translations t_vi
            on t_vi.doc_id = d.id and t_vi.locale = 'vi'
        left join public.doc_translations t_en
            on t_en.doc_id = d.id and t_en.locale = 'en'
        order by m.order_index, f.order_index, d.order_index, coalesce(t_vi.title, t_en.title, d.id::text)
        `,
    );

    return result.rows.map((row) => ({
        id: row.id,
        moduleId: row.module_id,
        moduleName: row.module_name,
        moduleSlug: row.module_slug,
        functionId: row.function_id,
        functionName: row.function_name,
        functionSlug: row.function_slug,
        orderIndex: row.order_index,
        published: row.published,
        coverImageUrl: row.cover_image_url,
        title: {
            vi: row.vi_title || "",
            en: row.en_title || "",
        },
        slug: {
            vi: row.vi_slug || "",
            en: row.en_slug || "",
        },
        content: {
            vi: row.vi_content || "",
            en: row.en_content || "",
        },
        routeByLang: {
            vi: buildRoute(
                row.module_slug,
                row.function_slug,
                row.vi_slug || row.en_slug || "",
            ),
            en: buildRoute(
                row.module_slug,
                row.function_slug,
                row.en_slug || row.vi_slug || "",
            ),
        },
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
    }));
}

export async function getAdminDocById(id: string) {
    const docs = await getAdminDocs();
    return docs.find((item) => item.id === id) || null;
}

export async function createAdminDoc(input: AdminDocInput) {
    validateInput(input);

    return withTransaction(async (client) => {
        const moduleId = await upsertModule(
            client,
            input.moduleSlug,
            input.moduleName,
        );
        const functionId = await upsertFunction(
            client,
            moduleId,
            input.functionSlug,
            input.functionName,
        );

        const docRes = await client.query<{ id: string }>(
            `
            insert into public.docs(function_id, order_index, published, cover_image_url)
            values ($1, $2, $3, $4)
            returning id
            `,
            [
                functionId,
                Number(input.orderIndex || 0),
                input.published,
                input.coverImageUrl.trim(),
            ],
        );

        const docId = docRes.rows[0].id;

        await upsertTranslation(client, {
            docId,
            functionId,
            locale: "vi",
            title: input.title.vi,
            slug: input.slug.vi,
            content: input.content.vi,
        });

        const hasEnglish = Boolean(
            input.title.en.trim() || input.slug.en.trim() || input.content.en,
        );

        if (input.published || hasEnglish) {
            await upsertTranslation(client, {
                docId,
                functionId,
                locale: "en",
                title: input.title.en || input.title.vi,
                slug: input.slug.en || input.slug.vi,
                content: input.content.en || input.content.vi,
            });
        }

        return docId;
    });
}

export async function updateAdminDoc(id: string, input: AdminDocInput) {
    validateInput(input);

    return withTransaction(async (client) => {
        const moduleId = await upsertModule(
            client,
            input.moduleSlug,
            input.moduleName,
        );
        const functionId = await upsertFunction(
            client,
            moduleId,
            input.functionSlug,
            input.functionName,
        );

        const updated = await client.query<{ id: string }>(
            `
            update public.docs
            set
                function_id = $2,
                order_index = $3,
                published = $4,
                cover_image_url = $5,
                updated_at = now()
            where id = $1
            returning id
            `,
            [
                id,
                functionId,
                Number(input.orderIndex || 0),
                input.published,
                input.coverImageUrl.trim(),
            ],
        );

        if (!updated.rows[0]) {
            throw new Error("Document not found.");
        }

        await upsertTranslation(client, {
            docId: id,
            functionId,
            locale: "vi",
            title: input.title.vi,
            slug: input.slug.vi,
            content: input.content.vi,
        });

        const hasEnglish = Boolean(
            input.title.en.trim() || input.slug.en.trim() || input.content.en,
        );

        if (input.published || hasEnglish) {
            await upsertTranslation(client, {
                docId: id,
                functionId,
                locale: "en",
                title: input.title.en || input.title.vi,
                slug: input.slug.en || input.slug.vi,
                content: input.content.en || input.content.vi,
            });
        } else {
            await client.query(
                `
                delete from public.doc_translations
                where doc_id = $1 and locale = 'en'
                `,
                [id],
            );
        }

        return id;
    });
}

export async function deleteAdminDoc(id: string) {
    const pool = getDbPool();
    await pool.query(
        `
        delete from public.docs
        where id = $1
        `,
        [id],
    );
}

export async function getAdminModules(): Promise<AdminModuleRecord[]> {
    const pool = getDbPool();
    const result = await pool.query<{
        id: string;
        slug: string;
        name: string;
        order_index: number;
    }>(
        `
        select id, slug, name, order_index
        from public.modules
        order by order_index, name
        `,
    );

    return result.rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        orderIndex: row.order_index,
    }));
}

export async function createAdminModule(input: AdminModuleInput) {
    assertRequired(input.slug, "slug");
    assertRequired(input.name, "name");

    const pool = getDbPool();
    const result = await pool.query<{ id: string }>(
        `
        insert into public.modules(slug, name, order_index)
        values ($1, $2, $3)
        returning id
        `,
        [
            sanitizeSlug(input.slug),
            input.name.trim(),
            Number(input.orderIndex || 0),
        ],
    );

    return result.rows[0].id;
}

export async function updateAdminModule(id: string, input: AdminModuleInput) {
    assertRequired(input.slug, "slug");
    assertRequired(input.name, "name");

    const pool = getDbPool();
    const result = await pool.query<{ id: string }>(
        `
        update public.modules
        set
            slug = $2,
            name = $3,
            order_index = $4,
            updated_at = now()
        where id = $1
        returning id
        `,
        [
            id,
            sanitizeSlug(input.slug),
            input.name.trim(),
            Number(input.orderIndex || 0),
        ],
    );

    if (!result.rows[0]) {
        throw new Error("Module not found.");
    }
}

export async function deleteAdminModule(id: string) {
    const pool = getDbPool();
    await pool.query(
        `
        delete from public.modules
        where id = $1
        `,
        [id],
    );
}

export async function getAdminFunctions(): Promise<AdminFunctionRecord[]> {
    const pool = getDbPool();
    const result = await pool.query<{
        id: string;
        module_id: string;
        module_name: string;
        module_slug: string;
        slug: string;
        name: string;
        order_index: number;
    }>(
        `
        select
            f.id,
            f.module_id,
            m.name as module_name,
            m.slug as module_slug,
            f.slug,
            f.name,
            f.order_index
        from public.functions f
        join public.modules m on m.id = f.module_id
        order by m.order_index, m.name, f.order_index, f.name
        `,
    );

    return result.rows.map((row) => ({
        id: row.id,
        moduleId: row.module_id,
        moduleName: row.module_name,
        moduleSlug: row.module_slug,
        slug: row.slug,
        name: row.name,
        orderIndex: row.order_index,
    }));
}

export async function createAdminFunction(input: AdminFunctionInput) {
    assertRequired(input.moduleId, "moduleId");
    assertRequired(input.slug, "slug");
    assertRequired(input.name, "name");

    const pool = getDbPool();
    const result = await pool.query<{ id: string }>(
        `
        insert into public.functions(module_id, slug, name, order_index)
        values ($1, $2, $3, $4)
        returning id
        `,
        [
            input.moduleId,
            sanitizeSlug(input.slug),
            input.name.trim(),
            Number(input.orderIndex || 0),
        ],
    );

    return result.rows[0].id;
}

export async function updateAdminFunction(
    id: string,
    input: AdminFunctionInput,
) {
    assertRequired(input.moduleId, "moduleId");
    assertRequired(input.slug, "slug");
    assertRequired(input.name, "name");

    const pool = getDbPool();
    const result = await pool.query<{ id: string }>(
        `
        update public.functions
        set
            module_id = $2,
            slug = $3,
            name = $4,
            order_index = $5,
            updated_at = now()
        where id = $1
        returning id
        `,
        [
            id,
            input.moduleId,
            sanitizeSlug(input.slug),
            input.name.trim(),
            Number(input.orderIndex || 0),
        ],
    );

    if (!result.rows[0]) {
        throw new Error("Function not found.");
    }
}

export async function deleteAdminFunction(id: string) {
    const pool = getDbPool();
    await pool.query(
        `
        delete from public.functions
        where id = $1
        `,
        [id],
    );
}
