// app/api/mock-interview/result/route.js

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

export async function GET(req) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) return NextResponse.json({ error: "No id provided" }, { status: 400 });

        const user = await db.user.findUnique({ where: { clerkUserId: userId } });
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        if (!db.mockInterview) {
            return NextResponse.json({ error: "Migration not run yet" }, { status: 500 });
        }

        const interview = await db.mockInterview.findFirst({
            where: { id, userId: user.id },
            include: { answers: { orderBy: { questionNo: "asc" } } },
        });

        if (!interview) return NextResponse.json({ error: "Not found" }, { status: 404 });

        return NextResponse.json({ interview });
    } catch (err) {
        console.error("[result-route]", err.message);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}