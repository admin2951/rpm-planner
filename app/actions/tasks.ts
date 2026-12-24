"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { readDate, readLines, readText } from "@/lib/form-data";
import type { TaskStatus } from "@prisma/client";

export type SaveResult = { id?: string; error?: string };

function readStatus(formData: FormData): TaskStatus {
  const raw = readText(formData, "status");
  return raw === "DOING" || raw === "DONE" ? raw : "TODO";
}

/** 新增或儲存一件事：名稱、備註、進度、日期、所屬專案（檔案另外上傳） */
export async function saveTaskAction(formData: FormData): Promise<SaveResult> {
  await requireUser();
  const id = readText(formData, "id");
  const title = readText(formData, "title");
  if (!title) return { error: "請輸入名稱" };

  const status = readStatus(formData);
  const data = {
    title,
    notes: readLines(formData, "notes"),
    status,
    dueDate: readDate(formData, "dueDate"),
    resultId: readText(formData, "resultId") || null,
  };

  if (!id) {
    const created = await prisma.task.create({
      data: { ...data, completedAt: status === "DONE" ? new Date() : null },
      select: { id: true },
    });
    revalidatePath("/", "layout");
    return created;
  }

  const row = await prisma.task.findUnique({ where: { id } });
  if (!row) return { error: "找不到這件事，可能已經刪除了" };
  await prisma.task.update({
    where: { id },
    data: { ...data, completedAt: status === "DONE" ? (row.completedAt ?? new Date()) : null },
  });
  revalidatePath("/", "layout");
  return { id };
}

/** 只改進度（清單上的打勾與下拉選單） */
export async function setTaskStatusAction(formData: FormData) {
  await requireUser();
  const row = await prisma.task.findUnique({ where: { id: readText(formData, "id") } });
  if (!row) return;
  const status = readStatus(formData);
  await prisma.task.update({
    where: { id: row.id },
    data: { status, completedAt: status === "DONE" ? (row.completedAt ?? new Date()) : null },
  });
  revalidatePath("/", "layout");
}

/** 只改日期（「明天再做」「今天做」） */
export async function setTaskDateAction(formData: FormData) {
  await requireUser();
  const dueDate = readDate(formData, "dueDate");
  if (!dueDate) return;
  await prisma.task.updateMany({ where: { id: readText(formData, "id") }, data: { dueDate } });
  revalidatePath("/", "layout");
}

export async function deleteTaskAction(formData: FormData) {
  await requireUser();
  await prisma.task.deleteMany({ where: { id: readText(formData, "id") } });
  revalidatePath("/", "layout");
}
