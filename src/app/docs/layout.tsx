"use client";

import { Suspense, useEffect, useState } from "react";
import DocsSidebar from "@/components/DocsSidebar";
import BrandHeader from "@/components/BrandHeader";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveLanguage } from "@/lib/i18n";
import { PublicModuleNode } from "@/types/docs";

function DocsLayoutContent({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const lang = resolveLanguage(searchParams.get("lang"));

    const [modules, setModules] = useState<PublicModuleNode[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const run = async () => {
            try {
                const response = await fetch(`/api/public/tree?lang=${lang}`, {
                    cache: "no-store",
                });
                const data = (await response.json()) as {
                    modules?: PublicModuleNode[];
                };

                setModules(data.modules || []);
            } catch (err) {
                console.error("Lỗi tải sidebar:", err);
            } finally {
                setLoading(false);
            }
        };

        run();
    }, [lang]);

    const activeDoc = modules
        .flatMap((module) => module.functions)
        .flatMap((func) => func.docs)
        .find(
            (doc) =>
                doc.routeByLang.vi === pathname ||
                doc.routeByLang.en === pathname,
        );

    if (loading) {
        return <main className="p-8">Đang tải tài liệu...</main>;
    }

    return (
        <>
            <BrandHeader
                logoHref={`/docs?lang=${lang}`}
                active="docs"
                rightAddon={
                    <LanguageSwitcher routeByLang={activeDoc?.routeByLang} />
                }
            />

            <div className="page-container flex flex-1 flex-col gap-4 py-4 lg:flex-row lg:py-8">
                <DocsSidebar modules={modules} activePath={pathname} />
                {children}
            </div>
        </>
    );
}

export default function DocsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense fallback={<main className="p-8">Đang tải tài liệu...</main>}>
            <DocsLayoutContent>{children}</DocsLayoutContent>
        </Suspense>
    );
}
