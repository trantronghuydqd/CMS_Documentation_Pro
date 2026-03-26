import { NextRequest, NextResponse } from "next/server";
import { createAdminModule, getAdminModules } from "@/lib/docs-repository";
import { AdminModuleInput } from "@/types/docs";

function toErrorMessage(error: unknown) {
    if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: string }).code === "23505"
    ) {
        return "Module slug đã tồn tại.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Có lỗi xảy ra.";
}

export async function GET() {
    try {
        const modules = await getAdminModules();
        return NextResponse.json({ modules }, { status: 200 });
    } catch (error) {
        console.error("GET /api/admin/modules failed", error);
        return NextResponse.json(
            { error: "Không thể tải danh sách module." },
            { status: 500 },
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const payload = (await req.json()) as AdminModuleInput;
        const id = await createAdminModule(payload);
        return NextResponse.json({ id }, { status: 201 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
