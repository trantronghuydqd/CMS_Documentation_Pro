import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <BrandHeader logoHref="/" active="admin" />

            <div className="border-b border-[#d3e3f8] bg-white/90">
                <div className="page-container flex flex-wrap items-center gap-2 py-3">
                    <Link
                        href="/admin/catalog"
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Catalog
                    </Link>
                    <Link
                        href="/admin/docs"
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Docs
                    </Link>
                    <Link
                        href="/admin/media"
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Media
                    </Link>
                </div>
            </div>

            <div className="relative flex-1 bg-[linear-gradient(180deg,#e9f3ff_0%,#f5f9ff_45%,#ffffff_100%)]">
                {children}
            </div>
        </>
    );
}
