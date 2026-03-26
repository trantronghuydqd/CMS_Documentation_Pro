import { NextRequest, NextResponse } from "next/server";
import {
    deleteAdminFunction,
    updateAdminFunction,
} from "@/lib/docs-repository";
import { AdminFunctionInput } from "@/types/docs";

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
        return "Function slug đã tồn tại trong module.";
    }

    if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: string }).code === "23503"
    ) {
        return "Không thể xóa function vì còn docs liên quan hoặc module không hợp lệ.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Có lỗi xảy ra.";
}

export async function PUT(req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        const payload = (await req.json()) as AdminFunctionInput;
        await updateAdminFunction(id, payload);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

export async function DELETE(_req: NextRequest, context: Context) {
    const { id } = await context.params;

    try {
        await deleteAdminFunction(id);
        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
