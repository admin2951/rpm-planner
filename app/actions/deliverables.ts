"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

// 交付物是舊功能，只保留勾選、編輯、刪除已經存在的

export async function toggleDeliverableAction(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") || "");
  if (!id) return;

  const row = await prisma.deliverable.findUnique({ where: { id } });
  if (!row) return;

  await prisma.deliverable.update({
    where: { id },
    data: { done: !row.done },
  });

  revalidatePath("/", "layout");
}

/** 逐格自動儲存：交付物的內容／連結／備註 */
export async function updateDeliverableAction(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") || "");
  if (!id) return;

  const row = await prisma.deliverable.findUnique({ where: { id } });
  if (!row) return;

  const title = String(formData.get("title") ?? row.title).trim() || row.title;
  const url = String(formData.get("url") ?? row.url ?? "").trim() || null;
  // 瀏覽器送出時換行會變成 \r\n，統一存成 \n
  const note = String(formData.get("note") ?? row.note ?? "").replace(/\r\n?/g, "\n").trim() || null;

  await prisma.deliverable.update({
    where: { id },
    data: { title, url, note },
  });

  revalidatePath("/", "layout");
}

export async function deleteDeliverableAction(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") || "");
  if (!id) return;

  const row = await prisma.deliverable.findUnique({ where: { id } });
  if (!row) return;

  await prisma.deliverable.delete({ where: { id } });
  revalidatePath("/", "layout");
}
