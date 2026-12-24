"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { readDate, readLines } from "@/lib/form-data";
import type { ActionState } from "./auth";

export async function upsertDailyNoteAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireUser();
  const date = readDate(formData, "date");
  if (!date) return { error: "缺少日期" };
  const content = readLines(formData, "content") ?? "";

  await prisma.dailyNote.upsert({
    where: { date },
    update: { content },
    create: { date, content },
  });

  revalidatePath("/daily");
  return { message: "已儲存" };
}
