export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { pdf } from "pdf-parse";
import OPENAI from "openai";
import { Embeddings } from "openai/resources";

const openai = new OPENAI({ apiKey: process.env.OPENAI_API_KEY});

function chunkText(text: string, maxLen = 800){
    const parts: string[] = [];
    let cur = "";
    const sentences = text.split(/(?<=[\.!\?])\s+/);

    for(const s of sentences){
        if ((cur + " " + s).length > maxLen) {
            if (cur.trim()) parts.push(cur.trim());
            cur = s;
        } 
        else {
            cur += " " + s;
        }
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
}

type PdfParseResult = {
  text: string;
  numpages?: number;     // optional in case the lib/version differs
  numrender?: number;
  info?: unknown;
  metadata?: unknown;
  version?: string;
};

export async function POST(req: Request){
    try{
        const form = await req.formData();
        const file = form.get("file") as File | null;
        if(!file) return NextResponse.json({ error: "No file"}, { status: 400});

        const buf = Buffer.from(await file.arrayBuffer());
        const parsed = (await pdf(buf)) as PdfParseResult;
        const text = parsed.text || "";
        const pages = parsed.numpages ?? undefined;
        if(!text.trim()) return NextResponse.json({ error: "No text found in PDF" }, { status: 400 });

        const { data: docRow, error: docErr } = await supabase
            .from("docs")
            .insert({ title: file.name, content: text, meta: { pages} })
            .select()
            .single()
        if(docErr) return NextResponse.json({ error: docErr.message }, { status: 500 });

        const chunks = chunkText(text);

        const emb = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: chunks
        });

        const rows = chunks.map((c,i) => ({
            doc_id: docRow.id,
            chunk_index: i,
            content: c,
            embedding: emb.data[i].embedding as unknown as number[]
        }));

        const { error: insErr } = await supabase.from("doc_chunks").insert(rows);
        if(insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

        return NextResponse.json({ ok: true, docId: docRow.id, chunks: rows.length });
    } catch(e: any){
        return NextResponse.json({ error: e.message || "Upload failed" }, { status: 500 })
    }
}