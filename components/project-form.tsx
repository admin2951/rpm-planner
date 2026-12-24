"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ResultStatus } from "@prisma/client";
import { deleteProjectAction, saveProjectAction } from "@/app/actions/projects";
import { Choice } from "@/components/choice";
import { LinkifiedText } from "@/components/linkified-text";

const field =
  "border border-clay bg-white px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink";

type Project = { id: string; title: string; purpose: string | null; status: ResultStatus; date: string };

function ProjectFields({ project, onDone }: { project?: Project; onDone?: () => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        setPending(true);
        setError("");
        try {
          const res = await saveProjectAction(new FormData(e.currentTarget));
          if (res.error) setError(res.error);
          else if (project) onDone?.();
          else router.push(`/projects/${res.id}`);
        } catch {
          setError("沒有存成功，請檢查網路後再試一次");
        } finally {
          setPending(false);
        }
      }}
      className="space-y-2.5"
    >
      {project && <input type="hidden" name="id" value={project.id} />}
      <input
        name="title"
        required
        defaultValue={project?.title}
        placeholder="專案名稱"
        aria-label="專案名稱"
        autoComplete="off"
        className={field + " w-full font-bold"}
      />
      <textarea
        name="purpose"
        rows={2}
        defaultValue={project?.purpose ?? ""}
        placeholder="說明（選填）"
        aria-label="說明"
        className={field + " block w-full [field-sizing:content]"}
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex items-center gap-2 text-xs text-muted">
          預計完成
          <input type="date" name="targetDate" defaultValue={project?.date} className={field + " text-xs"} />
        </label>
        {project && (
          <Choice
            name="status"
            defaultValue={project.status}
            options={[
              ["ACTIVE", "進行中"],
              ["DONE", "已完成"],
              // 以前封存過的才會看到這個選項
              ...(project.status === "ARCHIVED" ? ([["ARCHIVED", "已封存"]] as const) : []),
            ]}
          />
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
          {pending ? "儲存中…" : project ? "儲存" : "新增專案"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}

export function NewProject() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-sage-dark px-6 py-2.5 text-sm font-bold text-white hover:bg-moss"
      >
        ＋ 新增專案
      </button>
    );
  }
  return (
    <div className="bg-white p-4">
      <ProjectFields onDone={() => setOpen(false)} />
    </div>
  );
}

/** 專案頁最上面的說明；按「編輯」才展開欄位 */
export function ProjectInfo({ project }: { project: Project }) {
  const [editing, setEditing] = useState(false);
  if (!editing) {
    return (
      <div className="space-y-3">
        {project.purpose && (
          <p className="text-sm leading-relaxed text-ink">
            <LinkifiedText text={project.purpose} />
          </p>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs text-muted underline underline-offset-4 hover:text-ink"
        >
          編輯專案
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-3 bg-white p-4">
      <ProjectFields project={project} onDone={() => setEditing(false)} />
      <form
        action={deleteProjectAction}
        onSubmit={(e) => {
          if (
            !window.confirm(
              `刪除專案「${project.title}」？\n\n要做的事會變成「今天」頁的小事；進度與會議紀錄（含檔案）會一起刪除，無法復原。`
            )
          )
            e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={project.id} />
        <button type="submit" className="text-xs text-muted hover:text-red-600">
          刪除專案
        </button>
      </form>
    </div>
  );
}
