"use client";

import { useEffect, useState } from "react";
import { FileUp } from "lucide-react";
import { Badge, Card, useToast } from "@/components/ui";

interface AdminAckItem {
  id: number;
  publicId: string;
  category: string;
  originalFilename: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string;
}

export function AdminAcknowledgementsCard() {
  const { pushToast } = useToast();
  const [items, setItems] = useState<AdminAckItem[]>([]);
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);

  const loadList = async () => {
    const res = await fetch("/api/admin/acknowledgements");
    if (!res.ok) return;
    const json = (await res.json()) as { acknowledgements?: AdminAckItem[] };
    setItems(json.acknowledgements ?? []);
  };

  useEffect(() => {
    void loadList();
  }, []);

  const handleUpload = async () => {
    if (!files || files.length === 0) {
      pushToast("Select PDF files named <ID>-music.pdf or <ID>-dance.pdf.", "warning");
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }
      const res = await fetch("/api/admin/acknowledgements", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => ({}))) as {
        uploaded?: Array<{ filename: string }>;
        rejected?: Array<{ filename: string; reason: string }>;
        error?: string;
      };
      if (!res.ok && !(json.uploaded && json.uploaded.length > 0)) {
        const firstReason = json.rejected?.[0]
          ? `${json.rejected[0].filename}: ${json.rejected[0].reason}`
          : json.error;
        pushToast(firstReason ?? "Upload failed.", "error");
        return;
      }
      const okCount = json.uploaded?.length ?? 0;
      const errCount = json.rejected?.length ?? 0;
      pushToast(
        `Uploaded ${okCount} acknowledgement(s)${errCount > 0 ? ` (${errCount} rejected)` : ""}.`,
        errCount > 0 ? "warning" : "success"
      );
      setFiles(null);
      await loadList();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--teal)]">
          <FileUp className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            Music &amp; Dance Acknowledgements (Bulk Upload)
          </h2>
        </div>
        <Badge tone="teal">{items.length} Uploaded</Badge>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Upload one or more PDF files strictly named{" "}
        <code className="text-[var(--text)]">TB5821-music.pdf</code> or{" "}
        <code className="text-[var(--text)]">TG7392-dance.pdf</code>. Filenames are matched
        against registered Participant IDs and encrypted at rest.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          multiple
          accept="application/pdf,.pdf"
          onChange={(e) => setFiles(e.target.files)}
          className="text-xs text-[var(--text)] file:mr-3 file:rounded-[var(--radius-pill)] file:border-0 file:bg-[var(--bg-alt)] file:px-4 file:py-2 file:text-xs file:font-bold file:text-[var(--text)]"
        />
        <button
          type="button"
          disabled={busy || !files || files.length === 0}
          onClick={handleUpload}
          className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] bg-ember px-5 py-2 text-xs font-extrabold text-[var(--night)] shadow-ember disabled:opacity-50"
        >
          {busy ? "Uploading..." : "Upload Acknowledgements"}
        </button>
      </div>

      {items.length > 0 ? (
        <div className="max-h-56 overflow-y-auto border-t border-[var(--border-strong)]/10 pt-3 text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[var(--border-strong)]/15 font-bold text-[var(--text-muted)] uppercase">
                <th className="py-1.5 pr-3">Participant ID</th>
                <th className="py-1.5 pr-3">Category</th>
                <th className="py-1.5 pr-3">Filename</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ivory)]/10">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="py-1.5 pr-3 font-mono font-bold text-[var(--text)]">
                    {item.publicId}
                  </td>
                  <td className="py-1.5 pr-3 uppercase text-[var(--teal)]">{item.category}</td>
                  <td className="py-1.5 pr-3 text-[var(--text-muted)]">
                    {item.originalFilename ?? `${item.publicId}-${item.category}.pdf`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}
