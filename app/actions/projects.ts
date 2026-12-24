"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { readDate, readLines, readText } from "@/lib/form-data";
import type { SaveResult } from "./tasks";

// 資料表沿用原本的 Result（舊稱 RPM 條目），改名會讓部署時的 db push 把舊資料刪掉

/** 新增或儲存專案：名稱、說明、截止日、是否完成 */
export async function saveProjectAction(formData: FormData): Promise<SaveResult> {
  await requireUser();
  const id = readText(formData, "id");
  const title = readText(formData, "title");
  if (!title) return { error: "請輸入專案名稱" };

  const data = {
    title,
    purpose: readLines(formData, "purpose"),
    targetDate: readDate(formData, "targetDate"),
  };

  if (!id) {
    const created = await prisma.result.create({ data, select: { id: true } });
    revalidatePath("/", "layout");
    return created;
  }

  const raw = readText(formData, "status");
  const status = raw === "DONE" || raw === "ARCHIVED" ? raw : "ACTIVE";
  const { count } = await prisma.result.updateMany({ where: { id }, data: { ...data, status } });
  if (count === 0) return { error: "找不到這個專案，可能已經刪除了" };
  revalidatePath("/", "layout");
  return { id };
}

/** 刪除專案：底下的事會留在待辦，進度與會議紀錄（含附件）會一起刪除 */
export async function deleteProjectAction(formData: FormData) {
  await requireUser();
  await prisma.result.deleteMany({ where: { id: readText(formData, "id") } });
  revalidatePath("/", "layout");
  redirect("/projects");
}

/** 新增或修改一筆專案紀錄（進度或會議） */
export async function saveLogAction(formData: FormData): Promise<SaveResult> {
  await requireUser();
  const id = readText(formData, "id");
  const content = readLines(formData, "content");
  const date = readDate(formData, "date");
  if (!content) return { error: "請輸入內容" };
  if (!date) return { error: "請選擇日期" };
  const kind = readText(formData, "kind") === "MEETING" ? ("MEETING" as const) : ("PROGRESS" as const);

  if (id) {
    const { count } = await prisma.projectLog.updateMany({ where: { id }, data: { content, date, kind } });
    if (count === 0) return { error: "找不到這筆紀錄，可能已經刪除了" };
    revalidatePath("/", "layout");
    return { id };
  }

  const resultId = readText(formData, "resultId");
  const project = await prisma.result.findUnique({ where: { id: resultId }, select: { id: true } });
  if (!project) return { error: "找不到這個專案，可能已經刪除了" };
  const created = await prisma.projectLog.create({
    data: { resultId, content, date, kind },
    select: { id: true },
  });
  revalidatePath("/", "layout");
  return created;
}

export async function deleteLogAction(formData: FormData) {
  await requireUser();
  await prisma.projectLog.deleteMany({ where: { id: readText(formData, "id") } });
  revalidatePath("/", "layout");
}
