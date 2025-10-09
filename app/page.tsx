"use client";

import { useState, useRef, useCallback } from "react";

type Status = { kind: "idle" | "uploading" | "success" | "error"; msg?: string };

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  const [uploadPct, setUploadPct] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f && f.type === "application/pdf") {
      setFile(f);
      setStatus({ kind: "idle" });
    } else {
      setStatus({ kind: "error", msg: "Please drop a PDF file" });
    }
  }, []);

  const onPick = () => inputRef.current?.click();

  async function handleUpload() {
    if (!file) return;
    try {
      setStatus({ kind: "uploading", msg: "Indexing the document" });
      setUploadPct(10);

      const fd = new FormData();
      fd.append("file", file);

      // Progress for fetch is limited, we show staged progress for better feedback
      setUploadPct(40);
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      setUploadPct(80);

      const j = await r.json();
      if (!r.ok) {
        setStatus({ kind: "error", msg: j.error || "Upload failed" });
        setUploadPct(0);
        return;
      }
      setUploadPct(100);
      setTimeout(() => setUploadPct(0), 600);
      setStatus({ kind: "success", msg: `Indexed, chunks, ${j.chunks}` });
    } catch (e: any) {
      setStatus({ kind: "error", msg: e?.message || "Something went wrong" });
      setUploadPct(0);
    }
  }

  async function ask() {
    if (!q.trim()) return;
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
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-3xl">
        {/* Card */}
        <div className="backdrop-blur-sm bg-white/70 shadow-xl rounded-2xl border border-slate-200">
          {/* Header */}
          <div className="p-6 border-b border-slate-200 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              smartPDF
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Upload a PDF, then ask a question. The app answers from your document only.
            </p>
          </div>

          {/* Body */}
          <div className="p-6 space-y-8">
            {/* Upload area */}
            <section>
              <label className="block text-sm font-medium text-slate-800">
                Document
              </label>

              <div
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
                className="mt-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                onClick={onPick}
              >
                <div className="p-8 text-center">
                  <UploadIcon className="mx-auto h-8 w-8 text-slate-500" />
                  <p className="mt-2 text-slate-700">
                    Drag and drop your PDF here, or <span className="text-blue-600 underline">browse</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Only one file at a time</p>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (!f) return;
                    if (f.type !== "application/pdf") {
                      setStatus({ kind: "error", msg: "Please select a PDF file" });
                      return;
                    }
                    setFile(f);
                    setStatus({ kind: "idle" });
                  }}
                />
              </div>

              {/* Selected file */}
              {file && (
                <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-3">
                    <PdfIcon className="h-6 w-6 text-red-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{file.name}</p>
                      <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-sm text-slate-600 hover:text-slate-900"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Upload button and progress */}
              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={handleUpload}
                  disabled={!file || status.kind === "uploading"}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-white text-sm font-medium disabled:opacity-50"
                >
                  {status.kind === "uploading" ? "Indexing" : "Upload and Submit"}
                </button>

                {status.kind !== "idle" && (
                  <span
                    className={`text-sm ${status.kind === "error" ? "text-red-600" : status.kind === "success" ? "text-emerald-600" : "text-slate-700"}`}
                  >
                    {status.msg}
                  </span>
                )}
              </div>

              {status.kind === "uploading" && (
                <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-slate-900 transition-all"
                    style={{ width: `${uploadPct}%` }}
                  />
                </div>
              )}
            </section>

            {/* Ask area */}
            <section>
              <label className="block text-sm font-medium text-slate-800">
                Ask a question
              </label>
              <div className="mt-2 flex items-stretch gap-2">
                <input
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  placeholder="Type your question"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button
                  onClick={ask}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white text-sm font-medium hover:bg-blue-700"
                >
                  Ask
                </button>
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{a || "Your answer will appear here"}</p>
              </div>
            </section>
          </div>
        </div>

        {/* Footer note */}
        <p className="text-center text-xs text-slate-500 mt-4">
          Keep questions specific for best results. Short sentences work well.
        </p>
      </div>
    </main>
  );
}

/* Small inline icons, no dependencies */
function UploadIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M12 16v-9m0 0l-4 4m4-4l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M4 16.5v.5a3 3 0 003 3h10a3 3 0 003-3v-.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}
function PdfIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M14 3v5h5" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M8 15h1.8a1.2 1.2 0 000-2.4H8V15zM12 15v-2.4h1.6a.8.8 0 010 1.6H12zM16 12.6h1.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}
