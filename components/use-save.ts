"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SaveResult } from "@/app/actions/tasks";
import { uploadFiles } from "@/lib/upload";

/**
 * 表單送出的共用流程：先存文字，拿到 id 後再上傳檔案。
 * 回傳 true 代表文字已存好；檔案有失敗的話 message 會說明是哪一個。
 */
export function useSave(
  action: (formData: FormData) => Promise<SaveResult>,
  ownerKey: "taskId" | "logId"
) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function save(formData: FormData, files: File[]) {
    setPending(true);
    setMessage("");
    try {
      const { id, error } = await action(formData);
      if (error || !id) {
        setMessage(error ?? "沒有存成功，請再試一次");
        return { saved: false, clean: false };
      }
      const failed = files.length
        ? await uploadFiles(files, ownerKey === "taskId" ? { taskId: id } : { logId: id })
        : [];
      if (files.length) router.refresh();
      if (failed.length) setMessage(`文字已存好，但檔案沒傳成功：${failed.join("、")}`);
      return { saved: true, clean: failed.length === 0 };
    } catch {
      setMessage("沒有存成功，請檢查網路後再試一次");
      return { saved: false, clean: false };
    } finally {
      setPending(false);
    }
  }

  return { save, pending, message };
}
