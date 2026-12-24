"use client";

import { useRef, useState } from "react";
import type { TaskStatus } from "@prisma/client";
import { saveTaskAction } from "@/app/actions/tasks";
import { Choice } from "@/components/choice";
import { FilePicker } from "@/components/files";
import { useSave } from "@/components/use-save";

export const PROGRESS = [
  ["TODO", "未開始"],
  ["DOING", "進行中"],
  ["DONE", "完成"],
] as const;

const field =
  "border border-clay bg-white px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink";

/** 新增／編輯一件事共用的表單：名稱、備註、檔案、進度、日期 */
export function TaskForm({
  task,
  projects,
  projectId = "",
  defaultTitle = "",
  defaultDate = "",
  onDone,
}: {
  task?: { id: string; title: string; notes: string | null; status: TaskStatus; date: string };
  /** 給了才會出現「專案」選單 */
  projects?: { id: string; title: string }[];
  projectId?: string;
  defaultTitle?: string;
  defaultDate?: string;
  onDone?: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const { save, pending, message } = useSave(saveTaskAction, "taskId");

  return (
    <form
      ref={formRef}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const { saved, clean } = await save(new FormData(e.currentTarget), files);
        if (!saved) return;
        setFiles([]);
        if (!task) formRef.current?.reset();
        if (clean) onDone?.();
      }}
      className="space-y-2.5"
    >
      {task && <input type="hidden" name="id" value={task.id} />}
      {!projects && <input type="hidden" name="resultId" value={projectId} />}

      <input
        name="title"
        required
        defaultValue={task?.title ?? defaultTitle}
        placeholder="要做什麼？"
        aria-label="名稱"
        autoComplete="off"
        className={field + " w-full font-bold"}
      />
      <textarea
        name="notes"
        rows={2}
        defaultValue={task?.notes ?? ""}
        placeholder="備註（可以換行、貼網址）"
        aria-label="備註"
        className={field + " block w-full [field-sizing:content]"}
      />
      <FilePicker files={files} onChange={setFiles} />

      <div className="flex flex-wrap items-center gap-2.5">
        <Choice name="status" options={PROGRESS} defaultValue={task?.status ?? "TODO"} />
        <input
          type="date"
          name="dueDate"
          aria-label="日期"
          defaultValue={task ? task.date : defaultDate}
          className={field + " text-xs"}
        />
        {projects && (
          <select
            name="resultId"
            aria-label="專案"
            defaultValue={projectId}
            className={field + " max-w-[14rem] text-xs"}
          >
            <option value="">不屬於專案</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        )}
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
          {pending ? "儲存中…" : task ? "儲存" : "新增"}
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
