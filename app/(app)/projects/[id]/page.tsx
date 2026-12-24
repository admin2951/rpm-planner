import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/page-title";
import { ProgressBar } from "@/components/progress-bar";
import { ProjectInfo } from "@/components/project-form";
import { LogForm, LogList } from "@/components/project-logs";
import { SectionTitle } from "@/components/section-title";
import { TaskForm } from "@/components/task-form";
import { TaskList } from "@/components/task-list";
import { byDate, fileSelect, taskInclude, toTaskView } from "@/lib/task-view";
import { formatDayLabel, taipeiTodayKey, utcDayToKey } from "@/lib/date";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [project, projects] = await Promise.all([
    prisma.result.findUnique({
      where: { id },
      include: {
        tasks: { include: taskInclude, orderBy: byDate },
        logs: {
          include: { attachments: fileSelect },
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        },
      },
    }),
    prisma.result.findMany({
      where: { OR: [{ status: { not: "ARCHIVED" } }, { id }] },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);
  if (!project) notFound();

  const open = project.tasks.filter((t) => t.status !== "DONE");
  const done = project.tasks.filter((t) => t.status === "DONE");
  const date = project.targetDate ? utcDayToKey(project.targetDate) : "";

  return (
    <div className="space-y-8">
      <div>
        <Link href="/projects" className="text-xs text-muted hover:text-ink">
          ← 所有專案
        </Link>
        <h1 className="mb-4 mt-3 break-words text-3xl text-ink">{project.title}</h1>
        <div className="mb-4 max-w-md space-y-2">
          <ProgressBar done={done.length} total={project.tasks.length} />
          {date && <p className="text-xs text-muted">預計 {formatDayLabel(date)}完成</p>}
        </div>
        <ProjectInfo
          project={{
            id: project.id,
            title: project.title,
            purpose: project.purpose,
            status: project.status,
            date,
          }}
        />
      </div>

      <div className="space-y-3">
        <SectionTitle title="要做的事" count={open.length} />
        <TaskList
          tasks={open.map(toTaskView)}
          projects={projects}
          showProject={false}
          empty="目前沒有要做的事。"
        />
        <div className="bg-white p-4">
          <TaskForm projectId={project.id} />
        </div>
        {done.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm text-muted hover:text-ink">
              已完成（{done.length}）
            </summary>
            <div className="mt-3">
              <TaskList tasks={done.map(toTaskView)} projects={projects} showProject={false} empty="" />
            </div>
          </details>
        )}
      </div>

      <div className="space-y-3">
        <SectionTitle title="進度與會議" count={project.logs.length} />
        <div className="bg-white p-4">
          <LogForm projectId={project.id} today={taipeiTodayKey()} />
        </div>
        <LogList
          logs={project.logs.map((l) => {
            const key = utcDayToKey(l.date);
            return {
              id: l.id,
              kind: l.kind,
              date: key,
              dateLabel: formatDayLabel(key),
              content: l.content,
              files: l.attachments,
            };
          })}
          empty="還沒有紀錄。"
        />
      </div>
    </div>
  );
}
