import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { CHUNK_SIZE } from "@/lib/files";

type Ctx = { params: Promise<{ id: string }> };
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** 這幾種可以直接在瀏覽器打開；其他（尤其 HTML、SVG）一律下載，避免在本站網域執行 */
const INLINE = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf"]);

/** 接收一塊內容；收齊後標記為完成 */
export async function PUT(req: Request, { params }: Ctx) {
  if (!(await getSession())) return fail("請重新登入", 401);
  const { id } = await params;
  const seq = Number(new URL(req.url).searchParams.get("seq"));

  const file = await prisma.attachment.findUnique({ where: { id } });
  if (!file || file.complete) return fail("找不到這個上傳", 404);
  const total = Math.ceil(file.size / CHUNK_SIZE);
  if (!Number.isInteger(seq) || seq < 0 || seq >= total) return fail("檔案順序不正確");

  const data = new Uint8Array(await req.arrayBuffer());
  if (data.byteLength !== Math.min(CHUNK_SIZE, file.size - seq * CHUNK_SIZE)) {
    return fail("檔案內容不完整，請再試一次");
  }

  await prisma.attachmentChunk.upsert({
    where: { attachmentId_seq: { attachmentId: id, seq } },
    create: { attachmentId: id, seq, data },
    update: { data },
  });
  const complete = (await prisma.attachmentChunk.count({ where: { attachmentId: id } })) === total;
  if (complete) await prisma.attachment.update({ where: { id }, data: { complete: true } });
  return NextResponse.json({ complete });
}

/** 打開或下載：一塊一塊串流出去，大檔案也不會超過單次回應上限 */
export async function GET(_req: Request, { params }: Ctx) {
  if (!(await getSession())) return fail("請重新登入", 401);
  const { id } = await params;
  const file = await prisma.attachment.findUnique({ where: { id } });
  if (!file || !file.complete) return fail("找不到這個檔案", 404);

  const total = Math.ceil(file.size / CHUNK_SIZE);
  let seq = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (seq >= total) return controller.close();
      const chunk = await prisma.attachmentChunk.findUnique({
        where: { attachmentId_seq: { attachmentId: id, seq } },
      });
      if (!chunk) return controller.error(new Error("檔案內容不完整"));
      seq++;
      controller.enqueue(chunk.data);
    },
  });

  const inline = INLINE.has(file.type);
  // encodeURIComponent 不會跳脫 '()*，RFC 5987 需要
  const encoded = encodeURIComponent(file.name).replace(
    /['()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
  return new Response(stream, {
    headers: {
      "Content-Type": inline ? file.type : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encoded}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
