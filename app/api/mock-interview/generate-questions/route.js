// app/api/mock-interview/generate-questions/route.js

import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export async function POST(req) {
    let body = {};
    try { body = await req.json(); } catch {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const {
        role = "Software Engineer",
        type = "behavioral",
        difficulty = "medium",
        count = 5,
    } = body;

    if (!role.trim()) {
        return NextResponse.json({ error: "Role is required" }, { status: 400 });
    }

    const diffMap = {
        easy: "entry-level (0–2 years experience)",
        medium: "mid-level (3–5 years experience)",
        hard: "senior-level (6+ years experience)",
    };

    const typeGuide = {
        technical: `
- Ask ONLY about specific technologies, frameworks, APIs, and concepts in "${role}"
- Example for "React Developer": ask about hooks lifecycle, virtual DOM diffing, Context vs Redux, React.memo, Suspense, Server Components
- Example for "Node.js Developer": ask about event loop phases, clustering, streams, worker threads, memory leaks
- Example for "Python Developer": ask about GIL, asyncio, decorators, generators, metaclasses
- Every question MUST mention a specific concept from "${role}" — no generic questions
- Mix: concept explanation, trade-off analysis, debugging scenarios, best practices`,

        behavioral: `
- All questions must reference real situations a "${role}" would face
- Reference actual tools, workflows, and challenges specific to "${role}"
- Example for "React Developer": "Tell me about a time you had to optimize a React app with severe re-rendering issues — what tools did you use?"
- Cover: conflict resolution, technical decisions, learning new skills, mentoring, deadlines, failures`,

        "system-design": `
- Design systems that a "${role}" would actually build or architect
- Reference real scale, constraints, and relevant tech stack
- Example for "React Developer": "Design a micro-frontend architecture for a large e-commerce platform — walk through module federation, routing, and shared state"
- Cover: scalability, trade-offs, data flow, fault tolerance, monitoring`,

        hr: `
- Questions about career growth, motivation, and culture fit specific to "${role}"
- Reference the ecosystem, community, and career path of "${role}"
- Cover: why this technology, future of the field, work style, salary expectations, team collaboration`,
    };

    const prompt = `You are a world-class technical interviewer with deep expertise in "${role}".

Generate exactly ${parseInt(count)} UNIQUE, NON-REPETITIVE ${type} interview questions for a "${role}" candidate at ${diffMap[difficulty] ?? difficulty} level.

STRICT RULES:
1. EVERY question must be SPECIFICALLY about "${role}" — mention the actual technology/framework by name
2. NO generic questions like "Tell me about yourself" or "What is your greatest weakness" for technical type
3. NO repeated concepts — each question must cover a DIFFERENT topic
4. Questions must be realistic — something a senior ${role} interviewer would actually ask
5. Difficulty must match: ${diffMap[difficulty]}
6. For technical type — go deep into internals, not surface level

TYPE-SPECIFIC RULES:
${typeGuide[type] ?? typeGuide.behavioral}

TOPIC COVERAGE — spread questions across these areas (pick ${parseInt(count)} different ones):
- Core concepts and internals
- Performance and optimization  
- Architecture and design patterns
- Debugging and problem solving
- Testing and quality
- Security best practices
- Real-world scenarios
- Advanced features
- Common pitfalls and how to avoid them
- Integration with other tools/systems

Return ONLY a valid JSON array of exactly ${parseInt(count)} strings. Nothing else.
["Question 1?","Question 2?","Question 3?"]`;

    try {
        console.log("[questions] Calling gemini-2.5-flash for role:", role, "type:", type);
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const rawText = response.text();
        console.log("[questions] Raw:", rawText.slice(0, 200));

        const cleaned = rawText.replace(/```json|```/g, "").trim();
        const match = cleaned.match(/\[[\s\S]*\]/);

        if (match) {
            const questions = JSON.parse(match[0]);
            if (Array.isArray(questions) && questions.length > 0) {
                // Remove any duplicates just in case
                const unique = [...new Set(questions)];
                console.log("[questions] ✅ Generated", unique.length, "unique questions");
                return NextResponse.json({ questions: unique.slice(0, parseInt(count)), source: "gemini" });
            }
        }
        throw new Error("Could not parse questions from Gemini response");
    } catch (err) {
        console.error("[questions] Gemini error:", err.message);
        return NextResponse.json({
            questions: getFallback(role, type, parseInt(count)),
            source: "fallback",
        });
    }
}

function getFallback(role, type, count) {
    const r = role.trim();
    const pools = {
        technical: [
            `Explain the core internal architecture of ${r} and how it handles execution.`,
            `What are the most common performance bottlenecks in ${r} and how do you diagnose them?`,
            `How does ${r} handle concurrency and what are the pitfalls to watch for?`,
            `Explain memory management in ${r} and how to prevent memory leaks.`,
            `What design patterns do you apply most in ${r} and when do you choose each?`,
            `How do you write effective tests for ${r} applications — what's your testing pyramid?`,
            `What are the most critical security considerations when building with ${r}?`,
            `Explain how you would debug a production issue in ${r} with no stack trace.`,
            `How has ${r} evolved in recent versions and which new features do you use most?`,
            `How do you structure a large-scale ${r} codebase for maintainability?`,
        ],
        behavioral: [
            `Tell me about the most technically challenging ${r} project you've built. What made it hard?`,
            `Describe a time you had to optimize a ${r} application that was too slow for production.`,
            `Tell me about a time you introduced a significant improvement to a ${r} codebase.`,
            `Describe a situation where you had to make a difficult technical decision in ${r} with no clear right answer.`,
            `Tell me about a time a ${r} feature you built had a bug in production. How did you handle it?`,
            `Describe how you've helped a less experienced developer learn ${r}.`,
            `Tell me about a time you had to refactor legacy ${r} code under a tight deadline.`,
            `Describe a time you disagreed with your team about the right way to implement something in ${r}.`,
            `Tell me about a time you had to learn a new ${r} concept quickly to meet a deadline.`,
            `What is the ${r} project you are most proud of and why?`,
        ],
        "system-design": [
            `Design a production-ready architecture for a large application built with ${r}.`,
            `How would you set up a CI/CD pipeline for a ${r} application from scratch?`,
            `Design a monitoring and alerting system for a ${r} application serving 1M+ users.`,
            `How would you implement feature flags in a ${r} application without downtime?`,
            `Design a caching strategy for a high-traffic ${r} application.`,
            `How would you structure a ${r} monorepo for a team of 50 engineers?`,
            `Design an error handling and logging system for a distributed ${r} application.`,
            `How would you implement real-time features in a ${r} application at scale?`,
            `Design a database migration strategy for a ${r} application with zero downtime.`,
            `How would you architect ${r} for a multi-tenant SaaS product?`,
        ],
        hr: [
            `What first attracted you to ${r} and what keeps you excited about it today?`,
            `How do you stay current with the rapidly evolving ${r} ecosystem?`,
            `What do you think is the biggest challenge facing ${r} developers in the next few years?`,
            `How do you balance writing perfect ${r} code against shipping on time?`,
            `Describe your ideal team setup for working on ${r} projects.`,
            `How do you approach code reviews in a ${r} team — giving and receiving feedback?`,
            `What's something you wish you had known earlier in your ${r} career?`,
            `How do you handle situations where ${r} isn't the best tool but the team is committed to it?`,
            `What ${r} resources — books, blogs, courses — have shaped your thinking most?`,
            `Where do you see your ${r} career in the next 3 years?`,
        ],
    };
    const pool = pools[type] ?? pools.behavioral;
    return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}