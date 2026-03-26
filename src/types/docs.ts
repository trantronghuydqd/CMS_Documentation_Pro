export type SupportedLanguage = "vi" | "en";

export type LocalizedText = {
    vi: string;
    en: string;
};

export type PublicDocNode = {
    id: string;
    title: string;
    slug: string;
    route: string;
    routeByLang: {
        vi: string;
        en: string;
    };
    resolvedLocale: SupportedLanguage;
    orderIndex: number;
};

export type PublicFunctionNode = {
    id: string;
    name: string;
    slug: string;
    orderIndex: number;
    docs: PublicDocNode[];
};

export type PublicModuleNode = {
    id: string;
    name: string;
    slug: string;
    orderIndex: number;
    functions: PublicFunctionNode[];
};

export type PublicDocDetail = {
    docId: string;
    moduleSlug: string;
    functionSlug: string;
    title: string;
    slug: string;
    content: string;
    coverImageUrl: string;
    published: boolean;
    resolvedLocale: SupportedLanguage;
    routeByLang: {
        vi: string;
        en: string;
    };
};

export type AdminDocRecord = {
    id: string;
    moduleId: string;
    moduleName: string;
    moduleSlug: string;
    functionId: string;
    functionName: string;
    functionSlug: string;
    orderIndex: number;
    published: boolean;
    coverImageUrl: string;
    title: LocalizedText;
    slug: LocalizedText;
    content: LocalizedText;
    routeByLang: {
        vi: string;
        en: string;
    };
    createdAt?: string;
    updatedAt?: string;
};

export type AdminDocInput = {
    moduleSlug: string;
    moduleName: string;
    functionSlug: string;
    functionName: string;
    orderIndex: number;
    published: boolean;
    coverImageUrl: string;
    title: LocalizedText;
    slug: LocalizedText;
    content: LocalizedText;
};

export type AdminCatalog = {
    modules: Array<{
        id: string;
        slug: string;
        name: string;
        orderIndex: number;
    }>;
    functions: Array<{
        id: string;
        moduleId: string;
        slug: string;
        name: string;
        orderIndex: number;
    }>;
};

export type AdminModuleRecord = {
    id: string;
    slug: string;
    name: string;
    orderIndex: number;
};

export type AdminFunctionRecord = {
    id: string;
    moduleId: string;
    moduleName: string;
    moduleSlug: string;
    slug: string;
    name: string;
    orderIndex: number;
};

export type AdminModuleInput = {
    slug: string;
    name: string;
    orderIndex: number;
};

export type AdminFunctionInput = {
    moduleId: string;
    slug: string;
    name: string;
    orderIndex: number;
};
