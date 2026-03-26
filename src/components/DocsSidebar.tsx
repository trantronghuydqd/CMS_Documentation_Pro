"use client";

import Link from "next/link";
import { PublicModuleNode } from "@/types/docs";

type Props = {
    modules: PublicModuleNode[];
    activePath: string;
};

export default function DocsSidebar({ modules, activePath }: Props) {
    return (
        <aside className="w-full rounded-2xl border border-[#d3e3f8] bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:w-80 lg:self-start">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#134186]">
                ERP Docs
            </p>

            <div className="space-y-3">
                {modules.map((module) => (
                    <div key={module.id} className="space-y-2">
                        <p className="text-sm font-bold text-slate-900">
                            {module.name}
                        </p>

                        <div className="space-y-2">
                            {module.functions.map((func) => (
                                <div key={func.id} className="space-y-1 pl-2">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        {func.name}
                                    </p>

                                    <div className="space-y-1">
                                        {func.docs.map((doc) => {
                                            const isActive =
                                                activePath ===
                                                    doc.routeByLang.vi ||
                                                activePath ===
                                                    doc.routeByLang.en;

                                            return (
                                                <Link
                                                    key={doc.id}
                                                    href={doc.route}
                                                    className={`block rounded-md px-2 py-1.5 text-sm transition ${
                                                        isActive
                                                            ? "bg-[#e9f3fd] font-semibold text-[#134186]"
                                                            : "text-slate-700 hover:bg-[#f3f8ff]"
                                                    }`}
                                                >
                                                    {doc.title}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </aside>
    );
}
