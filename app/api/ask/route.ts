export const runtime = "nodejs";

import { NextResponse } from "next/server";
import OpenAI from "openai";
import { supabase } from "@/lib/supabase";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function embedOne(text: string){
    const r = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text
    });
    return r.data[0].embedding as unknown as number[];
}

export async function POST(req: Request){
    try{
        const { query } = await req.json();
        if(!query) return NextResponse.json({ error: "No query"}, {status: 400});

        const qVec = await embedOne(query);

        const { data: hits, error } = await supabase.rpc("match_chunks", {
            query_embedding: qVec,
            match_count: 8
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        const context = hits.map((h: any, i: number) => `C${i + 1}: ${h.content}`).join("\n\n");

        const system =
            "Answer only from the provided context, include short bracketed citations like [C1]. If the answer is not present, say you do not know. Keep the answer under 200 words.";
        const user = `Question: ${query}\n\nContext:\n${context}`;

        const resp = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            temperature: 0.2,
            messages: [
                { role: "system", content: system},
                { role: "user", content: user}
            ]

        });

        const answer = resp.choices[0]?.message?.content ?? "No answer";
        return NextResponse.json({ answer, hits });
    } catch(e: any){
        return NextResponse.json({ error: e.message || "Ask failed" }, { status: 500 });
    }
}