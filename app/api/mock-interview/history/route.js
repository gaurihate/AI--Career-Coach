// app/api/mock-interview/history/route.js

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

export async function GET() {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await db.user.findUnique({ where: { clerkUserId: userId } });
        if (!user) return NextResponse.json({ interviews: [] });

        // Check if mockInterview model exists on db
        if (!db.mockInterview) {
            console.error("[history] db.mockInterview is undefined — run: npx prisma migrate dev --name add_mock_interview");
            return NextResponse.json({ interviews: [], error: "Migration not run yet" });
        }

        const interviews = await db.mockInterview.findMany({
            where: { userId: user.id },
            orderBy: { completedAt: "desc" },
            include: { answers: { orderBy: { questionNo: "asc" } } },
            take: 50,
        });

        return NextResponse.json({ interviews });
    } catch (err) {
        console.error("[history-route]", err.message);
        return NextResponse.json({ interviews: [], error: err.message }, { status: 500 });
    }
}