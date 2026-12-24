import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { DailyNote } from "@/components/daily-note";
import { PageTitle } from "@/components/page-title";
import { LogList } from "@/components/project-logs";
import { SectionTitle } from "@/components/section-title";
import { fileSelect } from "@/lib/task-view";
import {
  dateKeyToUtcDay,
  formatDayLabel,
  shiftDateKey,
  taipeiDayRange,
  taipeiTodayKey,
} from "@/lib/date";

/** 每日：寫一段今天的紀錄；完成的事、專案進度與會議自動帶出來 */
export default async function DailyPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await requireUser();
  const { date } = await searchParams;
  const today = taipeiTodayKey();
  const key = /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? date! : today;

  const [note, done, logs] = await Promise.all([
    prisma.dailyNote.findUnique({ where: { date: dateKeyToUtcDay(key) } }),
    prisma.task.findMany({
      where: { status: "DONE", completedAt: taipeiDayRange(key) },
      select: { id: true, title: true },
      orderBy: { completedAt: "asc" },
    }),
    prisma.projectLog.findMany({
      where: { date: dateKeyToUtcDay(key) },
      include: { result: { select: { id: true, title: true } }, attachments: fileSelect },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const nav = "border border-clay bg-white px-3 py-1.5 text-xs text-ink hover:border-ink";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle en="Daily">
          {key === today ? "今天・" : ""}
          {formatDayLabel(key)}
        </PageTitle>
        <div className="flex gap-1.5 pb-4">
          <Link href={`/daily?date=${shiftDateKey(key, -1)}`} className={nav}>
            ← 前一天
          </Link>
          {key !== today && (
            <Link href="/daily" className={nav}>
              今天
            </Link>
          )}
          <Link href={`/daily?date=${shiftDateKey(key, 1)}`} className={nav}>
            後一天 →
          </Link>
        </div>
      </div>

      {/* key：換日期時整個重建，避免把前一天的文字帶到另一天 */}
      <DailyNote key={key} dateKey={key} content={note?.content ?? ""} />

      {logs.length > 0 && (
        <div>
          <SectionTitle title="專案進度與會議" count={logs.length} />
          <LogList
            logs={logs.map((l) => ({
              id: l.id,
              kind: l.kind,
              date: key,
              dateLabel: formatDayLabel(key),
              content: l.content,
              files: l.attachments,
              project: l.result,
            }))}
            empty=""
          />
        </div>
      )}

      <div>
        <SectionTitle title="完成的事" count={done.length} />
        {done.length === 0 ? (
          <p className="bg-white px-4 py-5 text-sm text-muted">在「待辦」打勾的事會自動出現在這裡。</p>
        ) : (
          <ul className="divide-y divide-clay bg-white">
            {done.map((t) => (
              <li key={t.id} className="flex gap-3 px-4 py-2.5 text-sm text-ink">
                <span aria-hidden className="text-sage">
                  ✓
                </span>
                {t.title}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href={`/log?date=${key}`}
        className="inline-block text-xs text-muted underline underline-offset-4 hover:text-ink"
      >
        以前的時段紀錄 →
      </Link>
    </div>
  );
}
