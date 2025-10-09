"use client";
import { useState } from "react";

export default function Home(){
  const [file, setFile] = useState<File | null>(null);
  const[status, setStatus] = useState("");
  const[q, setQ] = useState("");
  const[a, setA] = useState("");

  async function handleUpload(){
    if (!file) return;
    setStatus("Uploading and indexing");
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: fd });;
    const j = await r.json();
    setStatus(r.ok ? `Indexed, chunks, ${j.chunks}` : `Error, ${j.error}`);
  }

  async function ask(){
    if(!q.trim()) return;
    setA("Thinking");
    const r = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q })
    });
     const j = await r.json();
     setA(r.ok ? j.answer : `Error, ${j.error}`);
  }

   return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">PDF Q and A</h1>

      {/* Upload Section */}
      <div>
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button
          onClick={handleUpload}
          className="ml-2 px-3 py-2 bg-black text-white rounded"
        >
          Upload
        </button>
        <p className="mt-2 text-sm">{status}</p>
      </div>

      {/* Ask Section */}
      <div>
        <input
          className="border p-2 w-full"
          placeholder="Ask a question about your PDFs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          onClick={ask}
          className="mt-2 px-3 py-2 bg-black text-white rounded"
        >
          Ask
        </button>
        <pre className="mt-4 whitespace-pre-wrap">{a}</pre>
      </div>
    </main>
  );
}