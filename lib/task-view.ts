import type { Prisma } from "@prisma/client";
import type { TaskView } from "@/components/task-list";
import { formatDayLabel, taipeiTodayKey, utcDayToKey } from "@/lib/date";

export const fileSelect = {
  where: { complete: true },
  select: { id: true, name: true, size: true },
  orderBy: { createdAt: "asc" },
} satisfies Prisma.Task$attachmentsArgs;

/** 清單需要的關聯資料 */
export const taskInclude = {
  result: { select: { id: true, title: true } },
  attachments: fileSelect,
  deliverables: { orderBy: { order: "asc" } },
} satisfies Prisma.TaskInclude;

/** 有日期的先做，沒日期的排最後 */
export const byDate = [
  { dueDate: { sort: "asc", nulls: "last" } },
  { order: "asc" },
  { createdAt: "asc" },
] satisfies Prisma.TaskOrderByWithRelationInput[];

export function toTaskView(t: Prisma.TaskGetPayload<{ include: typeof taskInclude }>): TaskView {
  const date = t.dueDate ? utcDayToKey(t.dueDate) : "";
  return {
    id: t.id,
    title: t.title,
    notes: t.notes,
    status: t.status,
    date,
    dateLabel: date ? formatDayLabel(date) : "",
    overdue: date !== "" && date < taipeiTodayKey() && t.status !== "DONE",
    project: t.result,
    files: t.attachments,
    deliverables: t.deliverables,
  };
}
