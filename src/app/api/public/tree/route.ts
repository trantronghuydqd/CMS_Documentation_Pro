import { NextRequest, NextResponse } from "next/server";
import { getPublicTree } from "@/lib/docs-repository";

export async function GET(req: NextRequest) {
    try {
        const lang = req.nextUrl.searchParams.get("lang");
        const modules = await getPublicTree(lang);
        return NextResponse.json({ modules }, { status: 200 });
    } catch (error) {
        console.error("GET /api/public/tree failed", error);
        return NextResponse.json(
            { error: "Không thể tải cây tài liệu." },
            { status: 500 },
        );
    }
}
