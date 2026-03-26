"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { resolveLanguage } from "@/lib/i18n";
import { PublicDocDetail } from "@/types/docs";

type HeadingItem = {
    id: string;
    text: string;
    level: number;
};

function slugHeading(text: string) {
    return text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

function extractHeadings(content: string): HeadingItem[] {
    return content
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => /^#{2,4}\s+/.test(line))
        .map((line) => {
            const level = (line.match(/^#+/) || [""])[0].length;
            const text = line.replace(/^#{2,4}\s+/, "").trim();
            return {
                level,
                text,
                id: slugHeading(text),
            };
        })
        .filter((item) => Boolean(item.text));
}

function DocsDetailPageContent() {
    const params = useParams<{
        module: string;
        function: string;
        slug: string;
    }>();
    const searchParams = useSearchParams();
    const lang = resolveLanguage(searchParams.get("lang"));

    const [doc, setDoc] = useState<PublicDocDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            setError(null);

            try {
                const query = new URLSearchParams({
                    module: params.module,
                    function: params.function,
                    slug: params.slug,
                    lang,
                });
                const response = await fetch(
                    `/api/public/doc?${query.toString()}`,
                    {
                        cache: "no-store",
                    },
                );
                const data = (await response.json()) as {
                    doc?: PublicDocDetail;
                    error?: string;
                };

                if (!response.ok || !data.doc) {
                    setError(data.error || "Không tìm thấy tài liệu.");
                    setDoc(null);
                    return;
                }

                setDoc(data.doc);
            } catch {
                setError("Không thể tải dữ liệu tài liệu.");
                setDoc(null);
            } finally {
                setLoading(false);
            }
        };

        run();
    }, [lang, params.function, params.module, params.slug]);

    const headings = useMemo(
        () => extractHeadings(doc?.content || ""),
        [doc?.content],
    );

    if (loading) {
        return <div className="p-8">Đang tải tài liệu...</div>;
    }

    if (error || !doc) {
        return (
            <section className="min-w-0 flex-1 rounded-2xl border border-[#d3e3f8] bg-white p-6 shadow-sm lg:p-10">
                <div className="space-y-3">
                    <h1 className="text-2xl font-bold text-slate-900">
                        Không tìm thấy tài liệu
                    </h1>
                    <p className="text-red-700">{error}</p>
                    <Link
                        href={`/docs?lang=${lang}`}
                        className="text-[#134186] underline"
                    >
                        Quay về danh sách tài liệu
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <>
            <section className="min-w-0 flex-1 rounded-2xl border border-[#d3e3f8] bg-white p-6 shadow-sm lg:p-10">
                <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-[#134186]">
                    {doc.title}
                </h1>
                {!!doc.coverImageUrl?.trim() && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={doc.coverImageUrl.trim()}
                        alt={doc.title}
                        className="mb-6 max-h-96 w-full rounded-xl object-cover"
                        loading="lazy"
                    />
                )}
                <MarkdownRenderer content={doc.content} />
            </section>

            <aside className="hidden w-64 shrink-0 rounded-2xl border border-[#d3e3f8] bg-white p-4 shadow-sm xl:block">
                <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#134186]">
                    Mục lục
                </p>
                {headings.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Chưa có heading trong tài liệu.
                    </p>
                ) : (
                    <div className="space-y-1">
                        {headings.map((item) => (
                            <a
                                key={`${item.id}-${item.level}`}
                                href={`#${item.id}`}
                                className="block rounded px-2 py-1 text-sm text-slate-700 hover:bg-[#f3f8ff]"
                                style={{
                                    paddingLeft: `${(item.level - 2) * 12 + 8}px`,
                                }}
                            >
                                {item.text}
                            </a>
                        ))}
                    </div>
                )}
            </aside>
        </>
    );
}

export default function DocsDetailPage() {
    return (
        <Suspense fallback={<div className="p-8">Đang tải tài liệu...</div>}>
            <DocsDetailPageContent />
        </Suspense>
    );
}
