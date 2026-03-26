import { NextRequest, NextResponse } from "next/server";
import { deleteAdminModule, updateAdminModule } from "@/lib/docs-repository";
import { AdminModuleInput } from "@/types/docs";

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
        return "Module slug đã tồn tại.";
    }

    if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: string }).code === "23503"
    ) {
        return "Không thể xóa module vì còn function hoặc docs liên quan.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Có lỗi xảy ra.";
}

export async function PUT(req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        const payload = (await req.json()) as AdminModuleInput;
        await updateAdminModule(id, payload);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

export async function DELETE(_req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        await deleteAdminModule(id);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
