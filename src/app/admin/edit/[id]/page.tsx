"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ImageUploader from "@/components/ImageUploader";
import { slugify } from "@/lib/slugify";
import {
    AdminCatalog,
    AdminDocInput,
    AdminDocRecord,
    LocalizedText,
    SupportedLanguage,
} from "@/types/docs";

const defaultLocalized: LocalizedText = { vi: "", en: "" };

export default function EditDocPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const id = params.id;

    const [activeLang, setActiveLang] = useState<SupportedLanguage>("vi");
    const [moduleName, setModuleName] = useState("");
    const [moduleSlug, setModuleSlug] = useState("");
    const [functionName, setFunctionName] = useState("");
    const [functionSlug, setFunctionSlug] = useState("");
    const [title, setTitle] = useState<LocalizedText>(defaultLocalized);
    const [slug, setSlug] = useState<LocalizedText>(defaultLocalized);
    const [content, setContent] = useState<LocalizedText>(defaultLocalized);
    const [orderIndex, setOrderIndex] = useState(0);
    const [coverImageUrl, setCoverImageUrl] = useState("");
    const [published, setPublished] = useState(true);

    const [catalog, setCatalog] = useState<AdminCatalog>({
        modules: [],
        functions: [],
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            setError(null);

            try {
                const [docRes, catalogRes] = await Promise.all([
                    fetch(`/api/admin/docs/${id}`, { cache: "no-store" }),
                    fetch("/api/admin/catalog", { cache: "no-store" }),
                ]);

                const docData = (await docRes.json()) as {
                    doc?: AdminDocRecord;
                    error?: string;
                };
                const catalogData = (await catalogRes.json()) as AdminCatalog;

                if (!docRes.ok || !docData.doc) {
                    setError(docData.error || "Không tìm thấy tài liệu.");
                    return;
                }

                if (catalogRes.ok) {
                    setCatalog(catalogData);
                }

                const doc = docData.doc;
                setModuleName(doc.moduleName);
                setModuleSlug(doc.moduleSlug);
                setFunctionName(doc.functionName);
                setFunctionSlug(doc.functionSlug);
                setTitle(doc.title);
                setSlug(doc.slug);
                setContent(doc.content);
                setOrderIndex(doc.orderIndex);
                setCoverImageUrl(doc.coverImageUrl);
                setPublished(doc.published);
            } catch {
                setError("Không thể tải dữ liệu tài liệu.");
            } finally {
                setLoading(false);
            }
        };

        run();
    }, [id]);

    const moduleOptions = useMemo(() => catalog.modules, [catalog.modules]);
    const activeModuleId = useMemo(
        () => moduleOptions.find((item) => item.slug === moduleSlug)?.id,
        [moduleOptions, moduleSlug],
    );
    const functionOptions = useMemo(
        () =>
            catalog.functions.filter((item) =>
                activeModuleId ? item.moduleId === activeModuleId : true,
            ),
        [catalog.functions, activeModuleId],
    );

    const setLocalizedField = (
        setter: React.Dispatch<React.SetStateAction<LocalizedText>>,
        lang: SupportedLanguage,
        value: string,
    ) => {
        setter((prev) => ({ ...prev, [lang]: value }));
    };

    const generateSlug = () => {
        const current = title[activeLang].trim();
        if (!current) return;
        setSlug((prev) => ({ ...prev, [activeLang]: slugify(current) }));
    };

    const syncModuleBySlug = (nextSlug: string) => {
        const normalized = slugify(nextSlug);
        setModuleSlug(normalized);
        const selected = moduleOptions.find((item) => item.slug === normalized);
        if (selected) {
            setModuleName(selected.name);
        }
    };

    const syncFunctionBySlug = (nextSlug: string) => {
        const normalized = slugify(nextSlug);
        setFunctionSlug(normalized);
        const selected = functionOptions.find(
            (item) => item.slug === normalized,
        );
        if (selected) {
            setFunctionName(selected.name);
        }
    };

    const handleSubmit = async () => {
        setError(null);

        const payload: AdminDocInput = {
            moduleName,
            moduleSlug,
            functionName,
            functionSlug,
            title,
            slug,
            content,
            orderIndex,
            coverImageUrl,
            published,
        };

        setSubmitting(true);

        try {
            const response = await fetch(`/api/admin/docs/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = (await response.json()) as { error?: string };

            if (!response.ok) {
                setError(data.error || "Không thể cập nhật tài liệu.");
                return;
            }

            router.push("/admin/docs");
        } catch {
            setError("Không thể cập nhật tài liệu.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <main className="p-8">Đang tải tài liệu...</main>;
    }

    return (
        <main className="w-full p-6 lg:p-8">
            <h1 className="mb-6 text-3xl font-extrabold text-[#134186]">
                Chỉnh sửa tài liệu
            </h1>

            <div className="space-y-4 rounded-xl border border-[#d3e3f8] bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                    1) Cấu trúc Module / Function
                </h2>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            Module name
                        </label>
                        <input
                            value={moduleName}
                            onChange={(event) =>
                                setModuleName(event.target.value)
                            }
                            placeholder="Order Management"
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            Module slug
                        </label>
                        <input
                            list="module-slugs"
                            value={moduleSlug}
                            onChange={(event) =>
                                syncModuleBySlug(event.target.value)
                            }
                            placeholder="order-management"
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                        <datalist id="module-slugs">
                            {moduleOptions.map((item) => (
                                <option key={item.id} value={item.slug} />
                            ))}
                        </datalist>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            Function name
                        </label>
                        <input
                            value={functionName}
                            onChange={(event) =>
                                setFunctionName(event.target.value)
                            }
                            placeholder="Confirmed Order Management"
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            Function slug
                        </label>
                        <input
                            list="function-slugs"
                            value={functionSlug}
                            onChange={(event) =>
                                syncFunctionBySlug(event.target.value)
                            }
                            placeholder="confirmed-order-management"
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                        <datalist id="function-slugs">
                            {functionOptions.map((item) => (
                                <option key={item.id} value={item.slug} />
                            ))}
                        </datalist>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            Thứ tự tài liệu
                        </label>
                        <input
                            type="number"
                            value={orderIndex}
                            onChange={(event) =>
                                setOrderIndex(Number(event.target.value || 0))
                            }
                            placeholder="0"
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">
                            URL ảnh cover
                        </label>
                        <input
                            value={coverImageUrl}
                            onChange={(event) =>
                                setCoverImageUrl(event.target.value)
                            }
                            placeholder="https://..."
                            className="w-full rounded-md border border-slate-300 px-3 py-2"
                        />
                    </div>
                </div>

                <h2 className="pt-2 text-lg font-bold text-slate-900">
                    2) Nội dung theo ngôn ngữ
                </h2>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveLang("vi")}
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                            activeLang === "vi"
                                ? "bg-[#134186] text-white"
                                : "border border-slate-300 text-slate-700"
                        }`}
                    >
                        Tiếng Việt
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveLang("en")}
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                            activeLang === "en"
                                ? "bg-[#134186] text-white"
                                : "border border-slate-300 text-slate-700"
                        }`}
                    >
                        English
                    </button>
                </div>

                <input
                    placeholder={`Tiêu đề (${activeLang.toUpperCase()})`}
                    value={title[activeLang]}
                    onChange={(event) =>
                        setLocalizedField(
                            setTitle,
                            activeLang,
                            event.target.value,
                        )
                    }
                    className="w-full rounded-md border border-slate-300 px-3 py-2"
                />

                <div className="flex gap-2">
                    <input
                        placeholder={`Slug (${activeLang.toUpperCase()})`}
                        value={slug[activeLang]}
                        onChange={(event) =>
                            setLocalizedField(
                                setSlug,
                                activeLang,
                                slugify(event.target.value),
                            )
                        }
                        className="w-full rounded-md border border-slate-300 px-3 py-2"
                    />
                    <button
                        type="button"
                        onClick={generateSlug}
                        className="shrink-0 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Tạo slug
                    </button>
                </div>

                <textarea
                    rows={14}
                    value={content[activeLang]}
                    onChange={(event) =>
                        setLocalizedField(
                            setContent,
                            activeLang,
                            event.target.value,
                        )
                    }
                    placeholder={`Nội dung Markdown (${activeLang.toUpperCase()})`}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono"
                />

                <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">
                        Chèn ảnh vào nội dung
                    </p>
                    <ImageUploader
                        postSlug={
                            slug[activeLang] || title[activeLang] || "erp-doc"
                        }
                        onUploaded={(url) => {
                            setContent((prev) => ({
                                ...prev,
                                [activeLang]: `${prev[activeLang]}\n\n![hinh-anh](${url})\n`,
                            }));
                        }}
                    />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                        type="checkbox"
                        checked={published}
                        onChange={(event) => setPublished(event.target.checked)}
                    />
                    Xuất bản
                </label>

                {error && <p className="text-red-700">{error}</p>}

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="rounded-md bg-[#06A3DA] px-4 py-2 font-semibold text-white hover:bg-[#0e8dbb] disabled:opacity-60"
                    >
                        {submitting ? "Đang cập nhật..." : "Lưu thay đổi"}
                    </button>
                    <Link
                        href="/admin/docs"
                        className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Hủy
                    </Link>
                </div>
            </div>
        </main>
    );
}
