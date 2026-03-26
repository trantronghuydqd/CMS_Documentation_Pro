"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resolveLanguage } from "@/lib/i18n";
import { PublicModuleNode } from "@/types/docs";

function DocsIndexPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const lang = resolveLanguage(searchParams.get("lang"));
    const [modules, setModules] = useState<PublicModuleNode[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            try {
                const response = await fetch(`/api/public/tree?lang=${lang}`, {
                    cache: "no-store",
                });
                const data = (await response.json()) as {
                    modules?: PublicModuleNode[];
                };
                const tree = data.modules || [];

                setModules(tree);

                const firstDoc = tree
                    .flatMap((module) => module.functions)
                    .flatMap((func) => func.docs)[0];

                if (firstDoc) {
                    router.replace(`${firstDoc.route}?lang=${lang}`);
                }
            } catch {
                setError("Không thể tải tài liệu.");
            } finally {
                setLoading(false);
            }
        };

        run();
    }, [router, lang]);

    if (loading) {
        return <main className="p-8">Đang chuyển hướng...</main>;
    }

    if (error) {
        return <main className="p-8 text-red-700">{error}</main>;
    }

    return (
        <main className="mx-auto w-full max-w-5xl p-8">
            <h1 className="mb-4 text-2xl font-bold text-slate-900">
                Danh sách tài liệu
            </h1>
            <p className="text-slate-700">
                Đã tải {modules.length} module. Đang điều hướng tới tài liệu đầu
                tiên.
            </p>
        </main>
    );
}

export default function DocsIndexPage() {
    return (
        <Suspense fallback={<main className="p-8">Đang chuyển hướng...</main>}>
            <DocsIndexPageContent />
        </Suspense>
    );
}
