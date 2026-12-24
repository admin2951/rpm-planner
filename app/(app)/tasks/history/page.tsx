import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/page-title";
import { SectionTitle } from "@/components/section-title";
import { TaskList } from "@/components/task-list";
import { taskInclude, toTaskView } from "@/lib/task-view";
import { formatDayLabel, taipeiTodayKey } from "@/lib/date";

const PER_PAGE = 50;

/** 已完成：依完成的那一天（台灣時間）分組，新的在前 */
export default async function TaskHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireUser();
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);

  const [rows, total, projects] = await Promise.all([
    prisma.task.findMany({
      where: { status: "DONE" },
      include: taskInclude,
      orderBy: [{ completedAt: { sort: "desc", nulls: "last" } }, { id: "asc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.task.count({ where: { status: "DONE" } }),
    prisma.result.findMany({
      where: { status: { not: "ARCHIVED" } },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const groups = new Map<string, typeof rows>();
  for (const t of rows) {
    const key = t.completedAt ? taipeiTodayKey(t.completedAt) : "";
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/tasks" className="text-xs text-muted hover:text-ink">
          ← 回待辦
        </Link>
        <PageTitle en="Done">已完成，共 {total} 件</PageTitle>
      </div>

      {rows.length === 0 && <p className="bg-white px-4 py-5 text-sm text-muted">還沒有完成的事。</p>}
      {[...groups].map(([key, list]) => (
        <div key={key}>
          <SectionTitle title={key ? formatDayLabel(key) : "沒有完成日期"} count={list.length}>
            {key.slice(0, 4)}
          </SectionTitle>
          <TaskList tasks={list.map(toTaskView)} projects={projects} empty="" />
        </div>
      ))}

      <div className="flex justify-between text-sm">
        {page > 1 ? <Link href={`/tasks/history?page=${page - 1}`}>← 較近</Link> : <span />}
        {page * PER_PAGE < total && <Link href={`/tasks/history?page=${page + 1}`}>更早 →</Link>}
      </div>
    </div>
  );
}
