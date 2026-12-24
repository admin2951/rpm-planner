"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { ProjectLogKind } from "@prisma/client";
import { deleteLogAction, saveLogAction } from "@/app/actions/projects";
import { Choice } from "@/components/choice";
import { FileList, FilePicker } from "@/components/files";
import { LinkifiedText } from "@/components/linkified-text";
import { useSave } from "@/components/use-save";
import type { FileInfo } from "@/lib/files";

const KINDS = [
  ["PROGRESS", "進度"],
  ["MEETING", "會議"],
] as const;

export type LogView = {
  id: string;
  kind: ProjectLogKind;
  date: string;
  dateLabel: string;
  content: string;
  files: FileInfo[];
  project?: { id: string; title: string };
};

const field =
  "border border-clay bg-white px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink";

export function LogForm({
  projectId,
  today,
  log,
  onDone,
}: {
  projectId?: string;
  today?: string;
  log?: LogView;
  onDone?: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const { save, pending, message } = useSave(saveLogAction, "logId");

  return (
    <form
      ref={formRef}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const { saved, clean } = await save(new FormData(e.currentTarget), files);
        if (!saved) return;
        setFiles([]);
        if (!log) formRef.current?.reset();
        if (clean) onDone?.();
      }}
      className="space-y-2.5"
    >
      {log ? (
        <input type="hidden" name="id" value={log.id} />
      ) : (
        <input type="hidden" name="resultId" value={projectId} />
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice name="kind" options={KINDS} defaultValue={log?.kind ?? "PROGRESS"} />
        <input
          type="date"
          name="date"
          required
          aria-label="日期"
          defaultValue={log?.date ?? today}
          className={field + " text-xs"}
        />
      </div>
      <textarea
        name="content"
        required
        rows={3}
        defaultValue={log?.content}
        placeholder="做到哪裡了？開會說了什麼？"
        aria-label="內容"
        className={field + " block w-full [field-sizing:content]"}
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <FilePicker files={files} onChange={setFiles} />
        <span className="flex-1" />
        {onDone && (
          <button type="button" onClick={onDone} className="px-2 py-2 text-xs text-muted hover:text-ink">
            取消
          </button>
        )}
        <button
          type="submit"
          disabled={pending}
          className="bg-sage-dark px-6 py-2 text-sm font-bold text-white hover:bg-moss disabled:opacity-60"
        >
          {pending ? "儲存中…" : log ? "儲存" : "記下來"}
        </button>
      </div>
      {message && (
        <p role="alert" className="text-xs text-red-600">
          {message}
        </p>
      )}
    </form>
  );
}

export function LogList({ logs, empty }: { logs: LogView[]; empty: string }) {
  if (logs.length === 0) return <p className="bg-white px-4 py-5 text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-clay bg-white">
      {logs.map((l) => (
        <LogRow key={l.id} log={l} />
      ))}
    </ul>
  );
}

function LogRow({ log }: { log: LogView }) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <li className="space-y-3 bg-sand p-4">
        <LogForm log={log} onDone={() => setOpen(false)} />
        <FileList files={log.files} editable />
        <form
          action={deleteLogAction}
          onSubmit={(e) => {
            if (!window.confirm("刪除這筆紀錄？附加的檔案也會一起刪除。")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={log.id} />
          <button type="submit" className="text-xs text-muted hover:text-red-600">
            刪除這筆紀錄
          </button>
        </form>
      </li>
    );
  }
  return (
    <li className="space-y-1.5 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span
          className={
            "px-1.5 py-0.5 text-[11px] font-bold " +
            (log.kind === "MEETING" ? "bg-sage-dark text-white" : "bg-gold text-forest")
          }
        >
          {log.kind === "MEETING" ? "會議" : "進度"}
        </span>
        {log.project ? (
          <Link href={`/projects/${log.project.id}`} className="font-bold text-ink hover:underline">
            {log.project.title}
          </Link>
        ) : (
          <span>{log.dateLabel}</span>
        )}
        <span className="flex-1" />
        <button type="button" onClick={() => setOpen(true)} className="hover:text-ink">
          編輯
        </button>
      </div>
      <p className="text-sm leading-relaxed text-ink">
        <LinkifiedText text={log.content} />
      </p>
      <FileList files={log.files} />
    </li>
  );
}
