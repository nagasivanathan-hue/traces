"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Trash2, Upload } from "lucide-react";
import { MAX_PARTICIPANT_PHOTO_BYTES } from "@/lib/media/exif-strip";

export interface UploadedPhotoMeta {
  photoPath: string;
  photoGrant?: string;
  photoUrl?: string;
  previewDataUrl: string;
}

export function PhotoCropUploader({
  mode = "registration",
  required = false,
  existingPreviewUrl = null,
  onUploaded,
  onCleared,
}: {
  mode?: "registration" | "lookup";
  required?: boolean;
  existingPreviewUrl?: string | null;
  onUploaded: (result: UploadedPhotoMeta) => void;
  onCleared?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [rawImage, setRawImage] = useState<HTMLImageElement | null>(null);
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(40);
  const [previewUrl, setPreviewUrl] = useState<string | null>(existingPreviewUrl);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadedOk, setUploadedOk] = useState(Boolean(existingPreviewUrl));

  useEffect(() => {
    if (existingPreviewUrl && !previewUrl) {
      setPreviewUrl(existingPreviewUrl);
      setUploadedOk(true);
    }
  }, [existingPreviewUrl, previewUrl]);

  const cropToCanvasBlob = async (
    img: HTMLImageElement,
    fx: number,
    fy: number
  ): Promise<{ blob: Blob; dataUrl: string }> => {
    const targetW = 600;
    const targetH = 800; // strict 3:4 portrait aspect ratio
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    const srcRatio = img.naturalWidth / img.naturalHeight;
    const dstRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (srcRatio > dstRatio) {
      sw = Math.round(img.naturalHeight * dstRatio);
      sx = Math.round(((img.naturalWidth - sw) * fx) / 100);
    } else {
      sh = Math.round(img.naturalWidth / dstRatio);
      sy = Math.round(((img.naturalHeight - sh) * fy) / 100);
    }

    ctx.fillStyle = "#0A1022";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Unable to encode cropped image."))),
        "image/jpeg",
        0.9
      );
    });
    return { blob, dataUrl };
  };

  const uploadCropped = async (img: HTMLImageElement, fx: number, fy: number) => {
    setUploading(true);
    setErrorMsg(null);
    try {
      const { blob, dataUrl } = await cropToCanvasBlob(img, fx, fy);
      if (blob.size > MAX_PARTICIPANT_PHOTO_BYTES) {
        setErrorMsg("Cropped image exceeds 2 MB limit.");
        return;
      }
      const fd = new FormData();
      fd.append("file", new File([blob], "participant-photo.jpg", { type: "image/jpeg" }));
      fd.append("mode", mode);

      const res = await fetch("/api/participants/photo", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        photoPath?: string;
        photoGrant?: string;
        photoUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Photo upload failed.");
        return;
      }

      setPreviewUrl(dataUrl);
      setUploadedOk(true);
      onUploaded({
        photoPath: json.photoPath ?? "uploaded",
        photoGrant: json.photoGrant,
        photoUrl: json.photoUrl,
        previewDataUrl: dataUrl,
      });
    } catch {
      setErrorMsg("Unable to process or upload photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrorMsg("Select a JPEG, PNG, or WebP photograph.");
      return;
    }
    if (file.size > MAX_PARTICIPANT_PHOTO_BYTES) {
      setErrorMsg("Photograph file must be 2 MB or smaller.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.src = objectUrl;
      });
      setRawImage(img);
      await uploadCropped(img, focusX, focusY);
    } catch {
      setErrorMsg("Could not read selected image file.");
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleClear = () => {
    setRawImage(null);
    setPreviewUrl(null);
    setUploadedOk(false);
    setErrorMsg(null);
    if (inputRef.current) inputRef.current.value = "";
    onCleared?.();
  };

  return (
    <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg-alt)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[var(--text)]">
            Passport-Style Photo (3:4 · 600×800){" "}
            {required ? <span className="text-[var(--red)]">*</span> : null}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            JPEG, PNG or WebP up to 2 MB. Auto-cropped to 3:4 portrait with metadata stripped on upload.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {previewUrl ? (
            <div className="relative h-24 w-18 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--gold)]/60 bg-[var(--night)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Passport preview"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-24 w-18 flex-col items-center justify-center rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)]/35 bg-[var(--surface)] text-[10px] font-semibold text-[var(--text-muted)]">
              <Camera className="mb-1 h-4 w-4" aria-hidden="true" />
              <span>3:4</span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)] hover:opacity-95">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploading ? "Processing..." : previewUrl ? "Replace Photo" : "Upload Photo"}</span>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFilePick}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            {previewUrl ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--red)]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Remove</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {rawImage ? (
        <div className="grid gap-3 border-t border-[var(--border-strong)]/12 pt-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-[var(--text-muted)]">
            <span>Horizontal crop focus ({focusX}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={focusX}
              onChange={(e) => setFocusX(Number(e.target.value))}
              onMouseUp={() => void uploadCropped(rawImage, focusX, focusY)}
              onTouchEnd={() => void uploadCropped(rawImage, focusX, focusY)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--text-muted)]">
            <span>Vertical crop focus ({focusY}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={focusY}
              onChange={(e) => setFocusY(Number(e.target.value))}
              onMouseUp={() => void uploadCropped(rawImage, focusX, focusY)}
              onTouchEnd={() => void uploadCropped(rawImage, focusX, focusY)}
            />
          </label>
        </div>
      ) : null}

      {uploadedOk && !errorMsg ? (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--aqua)]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cropped (600×800) and securely attached to your pass.</span>
        </p>
      ) : null}

      {errorMsg ? (
        <p role="alert" className="text-xs font-semibold text-[var(--red)]">
          {errorMsg}
        </p>
      ) : null}
    </div>
  );
}
