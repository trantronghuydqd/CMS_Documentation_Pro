import { NextResponse } from "next/server";
import { getAdminCatalog } from "@/lib/docs-repository";

export async function GET() {
    try {
        const catalog = await getAdminCatalog();
        return NextResponse.json(catalog, { status: 200 });
    } catch (error) {
        console.error("GET /api/admin/catalog failed", error);
        return NextResponse.json(
            { error: "Không thể tải catalog." },
            { status: 500 },
        );
    }
}
