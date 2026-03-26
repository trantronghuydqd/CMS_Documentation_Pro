import { NextRequest, NextResponse } from "next/server";
import { createAdminFunction, getAdminFunctions } from "@/lib/docs-repository";
import { AdminFunctionInput } from "@/types/docs";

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
        return "Module không hợp lệ.";
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Có lỗi xảy ra.";
}

export async function GET() {
    try {
        const functions = await getAdminFunctions();
        return NextResponse.json({ functions }, { status: 200 });
    } catch (error) {
        console.error("GET /api/admin/functions failed", error);
        return NextResponse.json(
            { error: "Không thể tải danh sách function." },
            { status: 500 },
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const payload = (await req.json()) as AdminFunctionInput;
        const id = await createAdminFunction(payload);
        return NextResponse.json({ id }, { status: 201 });
    } catch (error) {
        const message = toErrorMessage(error);
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
