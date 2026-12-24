import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/page-title";
import { NewProject } from "@/components/project-form";
import { ProgressBar } from "@/components/progress-bar";
import { SectionTitle } from "@/components/section-title";
import { byDate } from "@/lib/task-view";
import { formatDayLabel, taipeiTodayKey, utcDayToKey } from "@/lib/date";

export default async function ProjectsPage() {
  await requireUser();
  const today = taipeiTodayKey();
  const projects = await prisma.result.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: { tasks: { select: { status: true, title: true }, orderBy: byDate } },
  });
  const active = projects.filter((p) => p.status === "ACTIVE");
  const closed = projects.filter((p) => p.status !== "ACTIVE");

  return (
    <div className="space-y-8">
      <PageTitle en="Projects">專案</PageTitle>
      <NewProject />

      <div>
        <SectionTitle title="進行中" count={active.length} />
        {active.length === 0 && (
          <p className="bg-white px-4 py-5 text-sm text-muted">目前沒有進行中的專案。</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {active.map((p) => {
            const next = p.tasks.find((t) => t.status !== "DONE");
            const date = p.targetDate ? utcDayToKey(p.targetDate) : "";
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="block space-y-3 bg-white p-4 hover:bg-sand">
                <p className="break-words font-bold text-ink">{p.title}</p>
                <ProgressBar
                  done={p.tasks.filter((t) => t.status === "DONE").length}
                  total={p.tasks.length}
                />
                {next && <p className="truncate text-xs text-muted">下一步：{next.title}</p>}
                {date && (
                  <p className={"text-xs " + (date < today ? "font-bold text-red-600" : "text-muted")}>
                    預計 {formatDayLabel(date)}完成{date < today && "・已超過"}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {closed.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted hover:text-ink">
            已結束的專案（{closed.length}）
          </summary>
          <ul className="mt-3 divide-y divide-clay bg-white">
            {closed.map((p) => (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="block px-4 py-3 text-sm text-ink hover:bg-sand">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
