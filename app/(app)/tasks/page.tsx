import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/page-title";
import { SectionTitle } from "@/components/section-title";
import { TaskForm } from "@/components/task-form";
import { TaskList } from "@/components/task-list";
import { TaskMonth, type TaskDay } from "@/components/task-month";
import { byDate, taskInclude, toTaskView } from "@/lib/task-view";
import {
  dateKeyToUtcDay,
  formatDayLabel,
  monthKeyOf,
  monthRange,
  shiftMonthKey,
  taipeiTodayKey,
  utcDayToKey,
} from "@/lib/date";

/**
 * 待辦：月曆、新增、一張清單。
 * 沒選日期時列出全部還沒做完的事；在月曆上點某一天就只看那天。
 */
export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; month?: string }>;
}) {
  await requireUser();
  const { day, month } = await searchParams;
  const today = taipeiTodayKey();
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(day ?? "") ? day! : "";
  const monthKey = /^\d{4}-\d{2}$/.test(month ?? "") ? month! : monthKeyOf(selected || today);
  const open = { status: { not: "DONE" } } as const;

  const [monthTasks, tasks, projects] = await Promise.all([
    prisma.task.findMany({
      where: {
        ...open,
        dueDate: { gte: monthRange(monthKey).from, lt: monthRange(shiftMonthKey(monthKey, 1)).from },
      },
      select: { title: true, dueDate: true },
      orderBy: byDate,
    }),
    prisma.task.findMany({
      where: { ...open, ...(selected && { dueDate: dateKeyToUtcDay(selected) }) },
      include: taskInclude,
      orderBy: byDate,
    }),
    prisma.result.findMany({
      where: { status: { not: "ARCHIVED" } },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const byDay = new Map<string, TaskDay>();
  for (const t of monthTasks) {
    const key = utcDayToKey(t.dueDate!);
    byDay.set(key, [...(byDay.get(key) ?? []), { title: t.title }]);
  }

  return (
    <div className="space-y-8">
      <PageTitle en="To Do">待辦</PageTitle>

      <TaskMonth monthKey={monthKey} selectedKey={selected} todayKey={today} byDay={byDay} />

      <div className="bg-white p-4">
        {/* 點了月曆的某一天，新增時就先帶那天的日期 */}
        <TaskForm key={selected} defaultDate={selected} projects={projects} />
      </div>

      <div>
        <SectionTitle
          title={selected ? `${formatDayLabel(selected)}要做的事` : "要做的事"}
          count={tasks.length}
        >
          {selected && (
            <Link href={`/tasks?month=${monthKey}`} scroll={false} className="underline underline-offset-4">
              看全部
            </Link>
          )}
        </SectionTitle>
        <TaskList
          tasks={tasks.map(toTaskView)}
          projects={projects}
          empty={selected ? "這天沒有要做的事。" : "都做完了。"}
        />
        <Link
          href="/tasks/history"
          className="mt-4 inline-block text-xs text-muted underline underline-offset-4 hover:text-ink"
        >
          看已經完成的 →
        </Link>
      </div>
    </div>
  );
}
