import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/page-title";
import { QuickAdd } from "@/components/quick-add";
import { SectionTitle } from "@/components/section-title";
import { TaskList, type TaskView } from "@/components/task-list";
import { TaskMonth, type TaskDay } from "@/components/task-month";
import { byDate, taskInclude, toTaskView } from "@/lib/task-view";
import {
  formatDayLabel,
  monthKeyOf,
  shiftDateKey,
  taipeiDayRange,
  taipeiTodayKey,
} from "@/lib/date";

/**
 * 今天：打開就知道要做什麼。
 * 小事（不屬於專案）和專案排到今天的事分兩邊放，不混在同一張清單。
 * 沒做完的會自動留到今天；在月曆點某一天就看那天。
 */
export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; month?: string }>;
}) {
  await requireUser();
  const { day, month } = await searchParams;
  const today = taipeiTodayKey();
  const key = /^\d{4}-\d{2}-\d{2}$/.test(day ?? "") ? day! : today;
  const isToday = key === today;
  const monthKey = /^\d{4}-\d{2}$/.test(month ?? "") ? month! : monthKeyOf(key);

  const [openRows, doneRows, projects] = await Promise.all([
    prisma.task.findMany({
      where: { status: { not: "DONE" } },
      include: taskInclude,
      orderBy: byDate,
    }),
    prisma.task.findMany({
      where: { status: "DONE", completedAt: taipeiDayRange(key) },
      include: taskInclude,
      orderBy: { completedAt: "desc" },
    }),
    prisma.result.findMany({
      where: { status: { not: "ARCHIVED" } },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const open = openRows.map(toTaskView);
  const done = doneRows.map(toTaskView);
  // 今天：包含之前沒做完留下來的；其他天：只看那天
  const due = open.filter((t) => t.date && (isToday ? t.date <= today : t.date === key));
  const isChore = (t: TaskView) => !t.project;
  const chores = due.filter(isChore);
  const projectTasks = due.filter((t) => t.project);
  const later = open.filter((t) => isChore(t) && t.date > today);
  const undated = open.filter((t) => isChore(t) && !t.date);

  const byDay = new Map<string, TaskDay>();
  for (const t of open) {
    if (!t.date.startsWith(monthKey)) continue;
    byDay.set(t.date, [...(byDay.get(t.date) ?? []), { title: t.title, project: !isChore(t) }]);
  }

  const tomorrow = { date: shiftDateKey(today, 1), label: "明天再做" };
  const doToday = { date: today, label: "今天做" };

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle en={isToday ? "Today" : "Day"}>
          {isToday && "今天・"}
          {formatDayLabel(key)}
        </PageTitle>
        {!isToday && (
          <Link
            href="/tasks"
            className="mb-4 border border-clay bg-white px-3 py-1.5 text-xs text-ink hover:border-ink"
          >
            回今天
          </Link>
        )}
      </div>

      <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr] lg:gap-8">
        <section className="min-w-0">
          <SectionTitle title="小事" count={chores.length} />
          <div className="space-y-3">
            <QuickAdd key={key} date={key} />
            <TaskList
              tasks={chores}
              projects={projects}
              day={key}
              move={isToday ? tomorrow : doToday}
              empty={isToday ? "今天沒有要處理的小事。" : "這天沒有小事。"}
            />
            {isToday && <Fold title="還沒排日期" tasks={undated} projects={projects} move={doToday} />}
            {isToday && <Fold title="之後的小事" tasks={later} projects={projects} move={doToday} />}
          </div>
        </section>

        <section className="min-w-0">
          <SectionTitle title="專案" count={projectTasks.length} />
          <div className="space-y-3">
            <TaskList
              tasks={projectTasks}
              projects={projects}
              day={key}
              empty={isToday ? "今天沒有專案排到的事。" : "這天沒有專案的事。"}
            />
            <Link
              href="/projects"
              className="inline-block text-xs text-muted underline underline-offset-4 hover:text-ink"
            >
              看所有專案 →
            </Link>
          </div>
        </section>
      </div>

      <Fold title={isToday ? "今天做完的" : "這天做完的"} tasks={done} projects={projects} />

      <TaskMonth monthKey={monthKey} selectedKey={isToday ? "" : key} todayKey={today} byDay={byDay} />

      <Link
        href="/tasks/history"
        className="inline-block text-xs text-muted underline underline-offset-4 hover:text-ink"
      >
        看以前完成的 →
      </Link>
    </div>
  );
}

/** 平常收起來，只留一行件數；沒有東西就不顯示 */
function Fold({
  title,
  ...list
}: { title: string } & Omit<Parameters<typeof TaskList>[0], "empty" | "day">) {
  if (list.tasks.length === 0) return null;
  return (
    <details>
      <summary className="cursor-pointer py-1 text-sm text-muted hover:text-ink">
        {title}（{list.tasks.length}）
      </summary>
      <div className="mt-2">
        <TaskList {...list} empty="" />
      </div>
    </details>
  );
}
