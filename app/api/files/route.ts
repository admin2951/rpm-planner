import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { MAX_FILE_SIZE, MAX_TOTAL_SIZE, formatSize } from "@/lib/files";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** 開始上傳一個檔案：先登記檔名與大小，內容再用 PUT 一塊一塊送 */
export async function POST(req: Request) {
  if (!(await getSession())) return fail("請重新登入", 401);

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 255) : "";
  const type = typeof body?.type === "string" ? body.type.slice(0, 100) : "";
  const size = body?.size;
  const taskId = typeof body?.taskId === "string" ? body.taskId : null;
  const logId = typeof body?.logId === "string" ? body.logId : null;

  if (!name || !Number.isInteger(size) || size <= 0) return fail("檔案資料不正確");
  if (size > MAX_FILE_SIZE) return fail(`超過 ${formatSize(MAX_FILE_SIZE)}`);
  if (!taskId === !logId) return fail("檔案要掛在一件事或一筆紀錄底下");

  const owner = taskId
    ? await prisma.task.findUnique({ where: { id: taskId }, select: { id: true } })
    : await prisma.projectLog.findUnique({ where: { id: logId! }, select: { id: true } });
  if (!owner) return fail("找不到要附加的項目", 404);

  // 傳到一半就中斷的檔案，隔天順手清掉
  await prisma.attachment.deleteMany({
    where: { complete: false, createdAt: { lt: new Date(Date.now() - 86400000) } },
  });
  const used = (await prisma.attachment.aggregate({ _sum: { size: true } }))._sum.size ?? 0;
  if (used + size > MAX_TOTAL_SIZE) {
    return fail(`檔案總量已達 ${formatSize(MAX_TOTAL_SIZE)} 上限，請先刪掉一些舊檔案`);
  }

  const row = await prisma.attachment.create({
    data: { name, type: type || "application/octet-stream", size, taskId, logId },
    select: { id: true },
  });
  return NextResponse.json(row);
}
