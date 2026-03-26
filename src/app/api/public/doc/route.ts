import { NextRequest, NextResponse } from "next/server";
import { getPublicDocByRoute } from "@/lib/docs-repository";

export async function GET(req: NextRequest) {
    const moduleSlug = req.nextUrl.searchParams.get("module");
    const functionSlug = req.nextUrl.searchParams.get("function");
    const docSlug = req.nextUrl.searchParams.get("slug");
    const lang = req.nextUrl.searchParams.get("lang");

    if (!moduleSlug || !functionSlug || !docSlug) {
        return NextResponse.json(
            { error: "Thiếu module/function/slug." },
            { status: 400 },
        );
    }

    try {
        const doc = await getPublicDocByRoute(
            moduleSlug,
            functionSlug,
            docSlug,
            lang,
        );

        if (!doc) {
            return NextResponse.json(
                { error: "Không tìm thấy tài liệu." },
                { status: 404 },
            );
        }

        return NextResponse.json({ doc }, { status: 200 });
    } catch (error) {
        console.error("GET /api/public/doc failed", error);
        return NextResponse.json(
            { error: "Không thể tải tài liệu." },
            { status: 500 },
        );
    }
}
