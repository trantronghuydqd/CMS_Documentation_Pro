import { NextRequest, NextResponse } from "next/server";
import { createAdminDoc, getAdminDocs } from "@/lib/docs-repository";
import { AdminDocInput } from "@/types/docs";

function toErrorMessage(error: unknown) {
    if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: string }).code === "23505"
    ) {
        return "Slug bị trùng trong cùng function theo ngôn ngữ. Vui lòng đổi slug.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Có lỗi xảy ra.";
}

export async function GET() {
    try {
        const docs = await getAdminDocs();
        return NextResponse.json({ docs }, { status: 200 });
    } catch (error) {
        console.error("GET /api/admin/docs failed", error);
        return NextResponse.json(
            { error: "Không thể tải danh sách tài liệu." },
            { status: 500 },
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const payload = (await req.json()) as AdminDocInput;
        const id = await createAdminDoc(payload);
        return NextResponse.json({ id }, { status: 201 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
