"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
    AdminDocInput,
    AdminDocRecord,
    AdminFunctionRecord,
    AdminModuleRecord,
} from "@/types/docs";

type PublishedFilter = "all" | "published" | "draft";

export default function AdminDocsPage() {
    const [docs, setDocs] = useState<AdminDocRecord[]>([]);
    const [modules, setModules] = useState<AdminModuleRecord[]>([]);
    const [functions, setFunctions] = useState<AdminFunctionRecord[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [moduleFilter, setModuleFilter] = useState("all");
    const [functionFilter, setFunctionFilter] = useState("all");
    const [publishedFilter, setPublishedFilter] =
        useState<PublishedFilter>("all");
    const [loading, setLoading] = useState(true);
    const [acting, setActing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const parseError = async (response: Response, fallback: string) => {
        const data = (await response.json()) as { error?: string };
        return data.error || fallback;
    };

    const fetchAll = async () => {
        setLoading(true);
        setError(null);

        try {
            const [moduleRes, functionRes, docRes] = await Promise.all([
                fetch("/api/admin/modules", { cache: "no-store" }),
                fetch("/api/admin/functions", { cache: "no-store" }),
                fetch("/api/admin/docs", { cache: "no-store" }),
            ]);

            const moduleData = (await moduleRes.json()) as {
                modules?: AdminModuleRecord[];
                error?: string;
            };
            const functionData = (await functionRes.json()) as {
                functions?: AdminFunctionRecord[];
                error?: string;
            };
            const docData = (await docRes.json()) as {
                docs?: AdminDocRecord[];
                error?: string;
            };

            if (!moduleRes.ok || !functionRes.ok || !docRes.ok) {
                setError(
                    moduleData.error ||
                        functionData.error ||
                        docData.error ||
                        "Không thể tải dữ liệu docs.",
                );
                setModules([]);
                setFunctions([]);
                setDocs([]);
                return;
            }

            setModules(moduleData.modules || []);
            setFunctions(functionData.functions || []);
            setDocs(docData.docs || []);
            setSelectedIds([]);
        } catch {
            setError("Không thể tải dữ liệu docs.");
            setModules([]);
            setFunctions([]);
            setDocs([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, []);

    const filteredFunctionOptions = useMemo(() => {
        if (moduleFilter === "all") return functions;
        return functions.filter((item) => item.moduleId === moduleFilter);
    }, [functions, moduleFilter]);

    const filteredDocs = useMemo(() => {
        return docs.filter((doc) => {
            if (moduleFilter !== "all" && doc.moduleId !== moduleFilter) {
                return false;
            }

            if (functionFilter !== "all" && doc.functionId !== functionFilter) {
                return false;
            }

            if (publishedFilter === "published" && !doc.published) {
                return false;
            }

            if (publishedFilter === "draft" && doc.published) {
                return false;
            }

            return true;
        });
    }, [docs, moduleFilter, functionFilter, publishedFilter]);

    const selectedVisibleIds = useMemo(
        () =>
            selectedIds.filter((id) =>
                filteredDocs.some((doc) => doc.id === id),
            ),
        [selectedIds, filteredDocs],
    );

    const allVisibleSelected =
        filteredDocs.length > 0 &&
        selectedVisibleIds.length === filteredDocs.length;

    const toggleSelectAllVisible = () => {
        if (allVisibleSelected) {
            setSelectedIds((prev) =>
                prev.filter((id) => !filteredDocs.some((doc) => doc.id === id)),
            );
            return;
        }

        setSelectedIds((prev) => {
            const next = new Set(prev);
            for (const doc of filteredDocs) {
                next.add(doc.id);
            }
            return [...next];
        });
    };

    const toggleSelectOne = (id: string) => {
        setSelectedIds((prev) => {
            if (prev.includes(id)) {
                return prev.filter((item) => item !== id);
            }
            return [...prev, id];
        });
    };

    const handleDeleteSingle = async (id: string) => {
        const ok = window.confirm("Bạn có chắc muốn xóa tài liệu này không?");
        if (!ok) return;

        setError(null);
        setActing(true);
        try {
            const response = await fetch(`/api/admin/docs/${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                setError(await parseError(response, "Xóa tài liệu thất bại."));
                return;
            }

            await fetchAll();
        } catch {
            setError("Xóa tài liệu thất bại.");
        } finally {
            setActing(false);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;

        const ok = window.confirm(
            `Xóa ${selectedIds.length} tài liệu đã chọn? Hành động này không thể hoàn tác.`,
        );
        if (!ok) return;

        setError(null);
        setActing(true);

        try {
            const results = await Promise.all(
                selectedIds.map(async (id) => {
                    const response = await fetch(`/api/admin/docs/${id}`, {
                        method: "DELETE",
                    });
                    return response.ok;
                }),
            );

            if (results.some((item) => !item)) {
                setError("Một số tài liệu xóa thất bại. Vui lòng thử lại.");
            }

            await fetchAll();
        } catch {
            setError("Xóa hàng loạt thất bại.");
        } finally {
            setActing(false);
        }
    };

    const handleBulkPublish = async (published: boolean) => {
        if (selectedIds.length === 0) return;

        const selectedDocs = docs.filter((doc) => selectedIds.includes(doc.id));
        if (selectedDocs.length === 0) return;

        setError(null);
        setActing(true);

        try {
            const results = await Promise.all(
                selectedDocs.map(async (doc) => {
                    const payload: AdminDocInput = {
                        moduleName: doc.moduleName,
                        moduleSlug: doc.moduleSlug,
                        functionName: doc.functionName,
                        functionSlug: doc.functionSlug,
                        title: doc.title,
                        slug: doc.slug,
                        content: doc.content,
                        orderIndex: doc.orderIndex,
                        coverImageUrl: doc.coverImageUrl,
                        published,
                    };

                    const response = await fetch(`/api/admin/docs/${doc.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                    });

                    return response.ok;
                }),
            );

            if (results.some((item) => !item)) {
                setError("Một số tài liệu cập nhật trạng thái thất bại.");
            }

            await fetchAll();
        } catch {
            setError("Cập nhật trạng thái hàng loạt thất bại.");
        } finally {
            setActing(false);
        }
    };

    return (
        <main className="w-full p-6 lg:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-3xl font-extrabold text-[#134186]">Docs</h1>
                <div className="flex gap-2">
                    <Link
                        href="/admin/create"
                        className="rounded-md bg-[#06A3DA] px-4 py-2 font-semibold text-white hover:bg-[#0e8dbb]"
                    >
                        Tạo tài liệu mới
                    </Link>
                    <button
                        type="button"
                        onClick={fetchAll}
                        disabled={loading || acting}
                        className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                        Tải lại
                    </button>
                </div>
            </div>

            {error && <p className="mb-4 text-red-700">{error}</p>}

            <section className="mb-4 grid gap-3 rounded-xl border border-[#d3e3f8] bg-white p-4 shadow-sm md:grid-cols-4">
                <select
                    value={moduleFilter}
                    onChange={(event) => {
                        const nextModule = event.target.value;
                        setModuleFilter(nextModule);
                        setFunctionFilter("all");
                    }}
                    className="rounded-md border border-slate-300 px-3 py-2"
                >
                    <option value="all">Tất cả module</option>
                    {modules.map((module) => (
                        <option key={module.id} value={module.id}>
                            {module.name}
                        </option>
                    ))}
                </select>

                <select
                    value={functionFilter}
                    onChange={(event) => setFunctionFilter(event.target.value)}
                    className="rounded-md border border-slate-300 px-3 py-2"
                >
                    <option value="all">Tất cả function</option>
                    {filteredFunctionOptions.map((fn) => (
                        <option key={fn.id} value={fn.id}>
                            {fn.name}
                        </option>
                    ))}
                </select>

                <select
                    value={publishedFilter}
                    onChange={(event) =>
                        setPublishedFilter(
                            event.target.value as PublishedFilter,
                        )
                    }
                    className="rounded-md border border-slate-300 px-3 py-2"
                >
                    <option value="all">Mọi trạng thái</option>
                    <option value="published">Đã xuất bản</option>
                    <option value="draft">Bản nháp</option>
                </select>

                <div className="text-sm text-slate-600">
                    Hiển thị: <b>{filteredDocs.length}</b> tài liệu
                </div>
            </section>

            <section className="space-y-4 rounded-xl border border-[#d3e3f8] bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleBulkPublish(true)}
                        disabled={acting || selectedIds.length === 0}
                        className="rounded-md border border-emerald-300 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                    >
                        Publish đã chọn
                    </button>
                    <button
                        type="button"
                        onClick={() => handleBulkPublish(false)}
                        disabled={acting || selectedIds.length === 0}
                        className="rounded-md border border-amber-300 px-3 py-1.5 text-sm font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-60"
                    >
                        Chuyển draft đã chọn
                    </button>
                    <button
                        type="button"
                        onClick={handleBulkDelete}
                        disabled={acting || selectedIds.length === 0}
                        className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                        Xóa đã chọn ({selectedIds.length})
                    </button>
                </div>

                {loading ? (
                    <p>Đang tải danh sách tài liệu...</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-[#f3f8ff] text-left text-[#134186]">
                                <tr>
                                    <th className="px-4 py-3">
                                        <input
                                            type="checkbox"
                                            checked={allVisibleSelected}
                                            onChange={toggleSelectAllVisible}
                                        />
                                    </th>
                                    <th className="px-4 py-3">
                                        Module / Function
                                    </th>
                                    <th className="px-4 py-3">Tiêu đề (VI)</th>
                                    <th className="px-4 py-3">Slug (VI)</th>
                                    <th className="px-4 py-3">Public</th>
                                    <th className="px-4 py-3">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredDocs.map((doc) => (
                                    <tr
                                        key={doc.id}
                                        className="border-t border-slate-200"
                                    >
                                        <td className="px-4 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(
                                                    doc.id,
                                                )}
                                                onChange={() =>
                                                    toggleSelectOne(doc.id)
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">
                                            <div className="font-semibold text-slate-900">
                                                {doc.moduleName}
                                            </div>
                                            <div>{doc.functionName}</div>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-slate-900">
                                            {doc.title.vi || "(Trống)"}
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">
                                            {doc.slug.vi || "(Trống)"}
                                        </td>
                                        <td className="px-4 py-3">
                                            {doc.published
                                                ? "Đã xuất bản"
                                                : "Bản nháp"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-2">
                                                <Link
                                                    href={`/admin/edit/${doc.id}`}
                                                    className="rounded-md bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-500"
                                                >
                                                    Sửa
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDeleteSingle(
                                                            doc.id,
                                                        )
                                                    }
                                                    className="rounded-md bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-500"
                                                >
                                                    Xóa
                                                </button>
                                                <Link
                                                    href={`${doc.routeByLang.vi}?lang=vi`}
                                                    className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                                                >
                                                    Xem
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
