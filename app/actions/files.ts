"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function deleteFileAction(id: string) {
  await requireUser();
  await prisma.attachment.deleteMany({ where: { id: String(id) } });
  revalidatePath("/", "layout");
}
