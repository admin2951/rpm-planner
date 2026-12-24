"use client";

import { useRef, useState, useTransition } from "react";
import { deleteFileAction } from "@/app/actions/files";
import { MAX_FILE_SIZE, formatSize, type FileInfo } from "@/lib/files";

/** 選檔案：可以一次選多個，也可以分次加；送出前能先移除 */
export function FilePicker({
  files,
  onChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [warning, setWarning] = useState("");

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <input
        ref={ref}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const picked = [...(e.target.files ?? [])];
          const ok = picked.filter((f) => f.size > 0 && f.size <= MAX_FILE_SIZE);
          setWarning(
            ok.length < picked.length ? `空檔案或超過 ${formatSize(MAX_FILE_SIZE)} 的沒有加入` : ""
          );
          onChange([...files, ...ok]);
          e.target.value = ""; // 移除後可以再選同一個檔案
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="border border-clay bg-white px-3 py-2 text-ink hover:border-ink"
      >
        ＋ 加檔案
      </button>
      {files.map((f, i) => (
        <span key={i} className="flex max-w-full items-center gap-1.5 bg-sand px-2 py-1.5 text-ink">
          <span className="truncate">{f.name}</span>
          <button
            type="button"
            aria-label={`移除 ${f.name}`}
            onClick={() => onChange(files.filter((_, j) => j !== i))}
            className="text-muted hover:text-red-600"
          >
            ✕
          </button>
        </span>
      ))}
      {warning && <span className="text-red-600">{warning}</span>}
    </div>
  );
}

/** 已經存好的檔案：點檔名打開或下載；editable 時可以刪除 */
export function FileList({ files, editable = false }: { files: FileInfo[]; editable?: boolean }) {
  const [pending, start] = useTransition();
  if (files.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 text-xs">
      {files.map((f) => (
        <li key={f.id} className="flex max-w-full items-center gap-1.5 bg-sand px-2 py-1">
          <a
            href={`/api/files/${f.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-ink underline underline-offset-2 hover:text-forest"
          >
            {f.name}
          </a>
          <span className="shrink-0 text-muted">{formatSize(f.size)}</span>
          {editable && (
            <button
              type="button"
              disabled={pending}
              aria-label={`刪除檔案 ${f.name}`}
              onClick={() => {
                if (window.confirm(`刪除檔案「${f.name}」？`)) start(() => deleteFileAction(f.id));
              }}
              className="text-muted hover:text-red-600"
            >
              ✕
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
