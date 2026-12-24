"use client";

import Link from "next/link";
import { useState } from "react";
import type { TaskStatus } from "@prisma/client";
import { deleteTaskAction, setTaskDateAction, setTaskStatusAction } from "@/app/actions/tasks";
import { DeliverableList, type Deliverable } from "@/components/deliverable-list";
import { FileList } from "@/components/files";
import { LinkifiedText } from "@/components/linkified-text";
import { PROGRESS, TaskForm } from "@/components/task-form";
import type { FileInfo } from "@/lib/files";

export type TaskView = {
  id: string;
  title: string;
  notes: string | null;
  status: TaskStatus;
  /** "YYYY-MM-DD"，沒有日期是空字串 */
  date: string;
  dateLabel: string;
  overdue: boolean;
  project: { id: string; title: string } | null;
  files: FileInfo[];
  deliverables: Deliverable[];
};

export function TaskList({
  tasks,
  projects,
  empty,
  ...options
}: {
  tasks: TaskView[];
  projects: { id: string; title: string }[];
  empty: string;
} & RowOptions) {
  if (tasks.length === 0) {
    return <p className="bg-white px-4 py-5 text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-clay bg-white">
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} projects={projects} {...options} />
      ))}
    </ul>
  );
}

type RowOptions = {
  showProject?: boolean;
  /** 清單是「某一天」的：同一天的日期不重複顯示 */
  day?: string;
  /** 每一列多一個改日期的捷徑，例如「明天再做」 */
  move?: { date: string; label: string };
};

function TaskRow({
  task,
  projects,
  showProject = true,
  day,
  move,
}: {
  task: TaskView;
  projects: { id: string; title: string }[];
} & RowOptions) {
  const [open, setOpen] = useState(false);
  const done = task.status === "DONE";

  if (open) {
    return (
      <li className="space-y-3 bg-sand p-4">
        <TaskForm
          task={task}
          projects={projects}
          projectId={task.project?.id}
          onDone={() => setOpen(false)}
        />
        <FileList files={task.files} editable />
        {task.deliverables.length > 0 && (
          <div>
            <p className="text-xs text-muted">以前記的交付物</p>
            <DeliverableList deliverables={task.deliverables} />
          </div>
        )}
        <form
          action={deleteTaskAction}
          onSubmit={(e) => {
            if (!window.confirm(`刪除「${task.title}」？附加的檔案也會一起刪除。`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={task.id} />
          <button type="submit" className="text-xs text-muted hover:text-red-600">
            刪除這件事
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <form action={setTaskStatusAction} className="pt-0.5">
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="status" value={done ? "TODO" : "DONE"} />
        <button
          type="submit"
          aria-label={`${done ? "取消完成" : "完成"}：${task.title}`}
          className={
            "flex h-5 w-5 items-center justify-center rounded-full border text-xs " +
            (done
              ? "border-sage bg-sage text-white"
              : "border-muted/60 text-transparent hover:border-sage hover:text-sage")
          }
        >
          ✓
        </button>
      </form>

      <div className="min-w-0 flex-1 space-y-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`編輯：${task.title}`}
          className={
            "block w-full break-words text-left text-sm font-bold hover:underline " +
            (done ? "text-muted line-through" : "text-ink")
          }
        >
          {task.title}
        </button>
        {task.notes && (
          <p className="text-xs leading-relaxed text-muted">
            <LinkifiedText text={task.notes} />
          </p>
        )}
        <FileList files={task.files} />
        {showProject && task.project && (
          <Link
            href={`/projects/${task.project.id}`}
            className="inline-block bg-gold px-1.5 py-0.5 text-[11px] text-forest hover:underline"
          >
            {task.project.title}
          </Link>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
        {task.dateLabel && task.date !== day && (
          <span className={"text-xs " + (task.overdue ? "font-bold text-red-600" : "text-muted")}>
            {task.dateLabel}
            {task.overdue && (task.project ? "・逾期" : "留下來的")}
          </span>
        )}
        {move && !done && (
          <form action={setTaskDateAction}>
            <input type="hidden" name="id" value={task.id} />
            <input type="hidden" name="dueDate" value={move.date} />
            <button
              type="submit"
              aria-label={`${move.label}：${task.title}`}
              className="py-0.5 text-xs text-muted underline underline-offset-4 hover:text-ink"
            >
              {move.label}
            </button>
          </form>
        )}
        {/* 小事打勾就好，不用管進度；專案的事才有進度可以選 */}
        {!task.project && task.status === "DOING" && (
          <span className="text-xs font-bold text-forest">進行中</span>
        )}
        {task.project && <form action={setTaskStatusAction}>
          <input type="hidden" name="id" value={task.id} />
          <select
            // 存好後用新的值重新掛載，避免表單重設時跳回舊選項
            key={task.status}
            name="status"
            aria-label={`進度：${task.title}`}
            defaultValue={task.status}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className={
              "border-0 bg-transparent py-0.5 text-xs outline-none " +
              (task.status === "DOING" ? "font-bold text-forest" : "text-muted")
            }
          >
            {PROGRESS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </form>}
      </div>
    </li>
  );
}
