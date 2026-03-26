import { NextRequest, NextResponse } from "next/server";
import {
    deleteAdminDoc,
    getAdminDocById,
    updateAdminDoc,
} from "@/lib/docs-repository";
import { AdminDocInput } from "@/types/docs";

type Context = {
    params: Promise<{ id: string }>;
};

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

export async function GET(_req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        const doc = await getAdminDocById(id);

        if (!doc) {
            return NextResponse.json(
                { error: "Không tìm thấy tài liệu." },
                { status: 404 },
            );
        }

        return NextResponse.json({ doc }, { status: 200 });
    } catch (error) {
        console.error("GET /api/admin/docs/[id] failed", error);
        return NextResponse.json(
            { error: "Không thể tải tài liệu." },
            { status: 500 },
        );
    }
}

export async function PUT(req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        const payload = (await req.json()) as AdminDocInput;
        await updateAdminDoc(id, payload);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

export async function DELETE(_req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        await deleteAdminDoc(id);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        console.error("DELETE /api/admin/docs/[id] failed", error);
        return NextResponse.json(
            { error: "Không thể xóa tài liệu." },
            { status: 500 },
        );
    }
}
