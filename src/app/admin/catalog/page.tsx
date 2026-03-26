"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { slugify } from "@/lib/slugify";
import { AdminFunctionRecord, AdminModuleRecord } from "@/types/docs";

type ModuleFormState = {
    name: string;
    slug: string;
    orderIndex: number;
};

type FunctionFormState = {
    moduleId: string;
    name: string;
    slug: string;
    orderIndex: number;
};

const emptyModuleForm: ModuleFormState = {
    name: "",
    slug: "",
    orderIndex: 0,
};

const emptyFunctionForm: FunctionFormState = {
    moduleId: "",
    name: "",
    slug: "",
    orderIndex: 0,
};

export default function CatalogPage() {
    const [modules, setModules] = useState<AdminModuleRecord[]>([]);
    const [functions, setFunctions] = useState<AdminFunctionRecord[]>([]);
    const [moduleForm, setModuleForm] =
        useState<ModuleFormState>(emptyModuleForm);
    const [functionForm, setFunctionForm] =
        useState<FunctionFormState>(emptyFunctionForm);
    const [editingModule, setEditingModule] =
        useState<AdminModuleRecord | null>(null);
    const [editingFunction, setEditingFunction] =
        useState<AdminFunctionRecord | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAll = async () => {
        setLoading(true);
        setError(null);

        try {
            const [moduleRes, functionRes] = await Promise.all([
                fetch("/api/admin/modules", { cache: "no-store" }),
                fetch("/api/admin/functions", { cache: "no-store" }),
            ]);

            const moduleData = (await moduleRes.json()) as {
                modules?: AdminModuleRecord[];
                error?: string;
            };
            const functionData = (await functionRes.json()) as {
                functions?: AdminFunctionRecord[];
                error?: string;
            };

            if (!moduleRes.ok || !functionRes.ok) {
                setError(
                    moduleData.error ||
                        functionData.error ||
                        "Không thể tải dữ liệu catalog.",
                );
                setModules([]);
                setFunctions([]);
                return;
            }

            setModules(moduleData.modules || []);
            setFunctions(functionData.functions || []);
            setFunctionForm((prev) => ({
                ...prev,
                moduleId: prev.moduleId || moduleData.modules?.[0]?.id || "",
            }));
        } catch {
            setError("Không thể tải dữ liệu catalog.");
            setModules([]);
            setFunctions([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, []);

    const parseError = async (response: Response, fallback: string) => {
        const data = (await response.json()) as { error?: string };
        return data.error || fallback;
    };

    const handleCreateModule = async () => {
        setError(null);
        setSaving(true);
        try {
            const response = await fetch("/api/admin/modules", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: moduleForm.name,
                    slug: slugify(moduleForm.slug || moduleForm.name),
                    orderIndex: Number(moduleForm.orderIndex || 0),
                }),
            });

            if (!response.ok) {
                setError(await parseError(response, "Tạo module thất bại."));
                return;
            }

            setModuleForm(emptyModuleForm);
            await fetchAll();
        } catch {
            setError("Tạo module thất bại.");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateModule = async () => {
        if (!editingModule) return;
        setError(null);
        setSaving(true);

        try {
            const response = await fetch(
                `/api/admin/modules/${editingModule.id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: editingModule.name,
                        slug: slugify(editingModule.slug || editingModule.name),
                        orderIndex: Number(editingModule.orderIndex || 0),
                    }),
                },
            );

            if (!response.ok) {
                setError(
                    await parseError(response, "Cập nhật module thất bại."),
                );
                return;
            }

            setEditingModule(null);
            await fetchAll();
        } catch {
            setError("Cập nhật module thất bại.");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteModule = async (id: string) => {
        const ok = window.confirm(
            "Xóa module này? Nếu còn function/docs thì sẽ bị chặn.",
        );
        if (!ok) return;

        setError(null);
        setSaving(true);
        try {
            const response = await fetch(`/api/admin/modules/${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                setError(await parseError(response, "Xóa module thất bại."));
                return;
            }

            await fetchAll();
        } catch {
            setError("Xóa module thất bại.");
        } finally {
            setSaving(false);
        }
    };

    const handleCreateFunction = async () => {
        setError(null);
        setSaving(true);

        try {
            const response = await fetch("/api/admin/functions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    moduleId: functionForm.moduleId,
                    name: functionForm.name,
                    slug: slugify(functionForm.slug || functionForm.name),
                    orderIndex: Number(functionForm.orderIndex || 0),
                }),
            });

            if (!response.ok) {
                setError(await parseError(response, "Tạo function thất bại."));
                return;
            }

            setFunctionForm((prev) => ({
                ...emptyFunctionForm,
                moduleId: prev.moduleId,
            }));
            await fetchAll();
        } catch {
            setError("Tạo function thất bại.");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateFunction = async () => {
        if (!editingFunction) return;
        setError(null);
        setSaving(true);

        try {
            const response = await fetch(
                `/api/admin/functions/${editingFunction.id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        moduleId: editingFunction.moduleId,
                        name: editingFunction.name,
                        slug: slugify(
                            editingFunction.slug || editingFunction.name,
                        ),
                        orderIndex: Number(editingFunction.orderIndex || 0),
                    }),
                },
            );

            if (!response.ok) {
                setError(
                    await parseError(response, "Cập nhật function thất bại."),
                );
                return;
            }

            setEditingFunction(null);
            await fetchAll();
        } catch {
            setError("Cập nhật function thất bại.");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteFunction = async (id: string) => {
        const ok = window.confirm(
            "Xóa function này? Nếu còn docs thì sẽ bị chặn.",
        );
        if (!ok) return;

        setError(null);
        setSaving(true);
        try {
            const response = await fetch(`/api/admin/functions/${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                setError(await parseError(response, "Xóa function thất bại."));
                return;
            }

            await fetchAll();
        } catch {
            setError("Xóa function thất bại.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="w-full p-6 lg:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-3xl font-extrabold text-[#134186]">
                    Catalog Module / Function
                </h1>
                <div className="flex gap-2">
                    <Link
                        href="/admin/docs"
                        className="rounded-md bg-[#06A3DA] px-4 py-2 font-semibold text-white hover:bg-[#0e8dbb]"
                    >
                        Sang Docs
                    </Link>
                    <button
                        type="button"
                        onClick={fetchAll}
                        disabled={loading || saving}
                        className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                        Tải lại
                    </button>
                </div>
            </div>

            {error && <p className="mb-4 text-red-700">{error}</p>}

            {loading ? (
                <p>Đang tải dữ liệu catalog...</p>
            ) : (
                <div className="space-y-8">
                    <section className="space-y-4 rounded-xl border border-[#d3e3f8] bg-white p-5 shadow-sm">
                        <h2 className="text-xl font-bold text-[#134186]">
                            CRUD Module
                        </h2>

                        <div className="grid gap-3 md:grid-cols-4">
                            <input
                                value={moduleForm.name}
                                onChange={(event) =>
                                    setModuleForm((prev) => ({
                                        ...prev,
                                        name: event.target.value,
                                    }))
                                }
                                placeholder="Module name"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <input
                                value={moduleForm.slug}
                                onChange={(event) =>
                                    setModuleForm((prev) => ({
                                        ...prev,
                                        slug: slugify(event.target.value),
                                    }))
                                }
                                placeholder="Module slug"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <input
                                type="number"
                                value={moduleForm.orderIndex}
                                onChange={(event) =>
                                    setModuleForm((prev) => ({
                                        ...prev,
                                        orderIndex: Number(
                                            event.target.value || 0,
                                        ),
                                    }))
                                }
                                placeholder="Order"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <button
                                type="button"
                                onClick={handleCreateModule}
                                disabled={saving}
                                className="rounded-md bg-[#06A3DA] px-4 py-2 font-semibold text-white hover:bg-[#0e8dbb] disabled:opacity-60"
                            >
                                Thêm module
                            </button>
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-[#f3f8ff] text-left text-[#134186]">
                                    <tr>
                                        <th className="px-3 py-2">Name</th>
                                        <th className="px-3 py-2">Slug</th>
                                        <th className="px-3 py-2">Order</th>
                                        <th className="px-3 py-2">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {modules.map((module) => {
                                        const isEditing =
                                            editingModule?.id === module.id;
                                        return (
                                            <tr
                                                key={module.id}
                                                className="border-t border-slate-200"
                                            >
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            value={
                                                                editingModule.name
                                                            }
                                                            onChange={(event) =>
                                                                setEditingModule(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  name: event
                                                                                      .target
                                                                                      .value,
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        module.name
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            value={
                                                                editingModule.slug
                                                            }
                                                            onChange={(event) =>
                                                                setEditingModule(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  slug: slugify(
                                                                                      event
                                                                                          .target
                                                                                          .value,
                                                                                  ),
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        module.slug
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            type="number"
                                                            value={
                                                                editingModule.orderIndex
                                                            }
                                                            onChange={(event) =>
                                                                setEditingModule(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  orderIndex:
                                                                                      Number(
                                                                                          event
                                                                                              .target
                                                                                              .value ||
                                                                                              0,
                                                                                      ),
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        module.orderIndex
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="flex flex-wrap gap-2">
                                                        {isEditing ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={
                                                                        handleUpdateModule
                                                                    }
                                                                    className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-500"
                                                                >
                                                                    Lưu
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingModule(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                                                                >
                                                                    Hủy
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingModule(
                                                                            module,
                                                                        )
                                                                    }
                                                                    className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-500"
                                                                >
                                                                    Sửa
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleDeleteModule(
                                                                            module.id,
                                                                        )
                                                                    }
                                                                    className="rounded-md bg-red-600 px-3 py-1.5 text-white hover:bg-red-500"
                                                                >
                                                                    Xóa
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="space-y-4 rounded-xl border border-[#d3e3f8] bg-white p-5 shadow-sm">
                        <h2 className="text-xl font-bold text-[#134186]">
                            CRUD Function
                        </h2>

                        <div className="grid gap-3 md:grid-cols-5">
                            <select
                                value={functionForm.moduleId}
                                onChange={(event) =>
                                    setFunctionForm((prev) => ({
                                        ...prev,
                                        moduleId: event.target.value,
                                    }))
                                }
                                className="rounded-md border border-slate-300 px-3 py-2"
                            >
                                <option value="">Chọn module</option>
                                {modules.map((module) => (
                                    <option key={module.id} value={module.id}>
                                        {module.name}
                                    </option>
                                ))}
                            </select>
                            <input
                                value={functionForm.name}
                                onChange={(event) =>
                                    setFunctionForm((prev) => ({
                                        ...prev,
                                        name: event.target.value,
                                    }))
                                }
                                placeholder="Function name"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <input
                                value={functionForm.slug}
                                onChange={(event) =>
                                    setFunctionForm((prev) => ({
                                        ...prev,
                                        slug: slugify(event.target.value),
                                    }))
                                }
                                placeholder="Function slug"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <input
                                type="number"
                                value={functionForm.orderIndex}
                                onChange={(event) =>
                                    setFunctionForm((prev) => ({
                                        ...prev,
                                        orderIndex: Number(
                                            event.target.value || 0,
                                        ),
                                    }))
                                }
                                placeholder="Order"
                                className="rounded-md border border-slate-300 px-3 py-2"
                            />
                            <button
                                type="button"
                                onClick={handleCreateFunction}
                                disabled={saving || !functionForm.moduleId}
                                className="rounded-md bg-[#06A3DA] px-4 py-2 font-semibold text-white hover:bg-[#0e8dbb] disabled:opacity-60"
                            >
                                Thêm function
                            </button>
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-[#f3f8ff] text-left text-[#134186]">
                                    <tr>
                                        <th className="px-3 py-2">Module</th>
                                        <th className="px-3 py-2">Name</th>
                                        <th className="px-3 py-2">Slug</th>
                                        <th className="px-3 py-2">Order</th>
                                        <th className="px-3 py-2">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {functions.map((fn) => {
                                        const isEditing =
                                            editingFunction?.id === fn.id;
                                        return (
                                            <tr
                                                key={fn.id}
                                                className="border-t border-slate-200"
                                            >
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <select
                                                            value={
                                                                editingFunction.moduleId
                                                            }
                                                            onChange={(event) =>
                                                                setEditingFunction(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  moduleId:
                                                                                      event
                                                                                          .target
                                                                                          .value,
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        >
                                                            {modules.map(
                                                                (module) => (
                                                                    <option
                                                                        key={
                                                                            module.id
                                                                        }
                                                                        value={
                                                                            module.id
                                                                        }
                                                                    >
                                                                        {
                                                                            module.name
                                                                        }
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                    ) : (
                                                        fn.moduleName
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            value={
                                                                editingFunction.name
                                                            }
                                                            onChange={(event) =>
                                                                setEditingFunction(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  name: event
                                                                                      .target
                                                                                      .value,
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        fn.name
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            value={
                                                                editingFunction.slug
                                                            }
                                                            onChange={(event) =>
                                                                setEditingFunction(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  slug: slugify(
                                                                                      event
                                                                                          .target
                                                                                          .value,
                                                                                  ),
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        fn.slug
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {isEditing ? (
                                                        <input
                                                            type="number"
                                                            value={
                                                                editingFunction.orderIndex
                                                            }
                                                            onChange={(event) =>
                                                                setEditingFunction(
                                                                    (prev) =>
                                                                        prev
                                                                            ? {
                                                                                  ...prev,
                                                                                  orderIndex:
                                                                                      Number(
                                                                                          event
                                                                                              .target
                                                                                              .value ||
                                                                                              0,
                                                                                      ),
                                                                              }
                                                                            : prev,
                                                                )
                                                            }
                                                            className="w-full rounded-md border border-slate-300 px-2 py-1"
                                                        />
                                                    ) : (
                                                        fn.orderIndex
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="flex flex-wrap gap-2">
                                                        {isEditing ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={
                                                                        handleUpdateFunction
                                                                    }
                                                                    className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-500"
                                                                >
                                                                    Lưu
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingFunction(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                                                                >
                                                                    Hủy
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingFunction(
                                                                            fn,
                                                                        )
                                                                    }
                                                                    className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-500"
                                                                >
                                                                    Sửa
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleDeleteFunction(
                                                                            fn.id,
                                                                        )
                                                                    }
                                                                    className="rounded-md bg-red-600 px-3 py-1.5 text-white hover:bg-red-500"
                                                                >
                                                                    Xóa
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}
