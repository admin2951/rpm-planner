import { CHUNK_SIZE, MAX_FILE_SIZE, formatSize } from "@/lib/files";

export type FileOwner = { taskId: string } | { logId: string };

async function check(res: Response) {
  if (res.ok) return res.json();
  const body = await res.json().catch(() => null);
  throw new Error(body?.error ?? `上傳失敗（${res.status}）`);
}

async function uploadOne(file: File, owner: FileOwner) {
  if (file.size === 0) throw new Error("這是空檔案");
  if (file.size > MAX_FILE_SIZE) throw new Error(`超過 ${formatSize(MAX_FILE_SIZE)}`);

  const { id } = await check(
    await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...owner, name: file.name, type: file.type, size: file.size }),
    })
  );
  for (let seq = 0; seq * CHUNK_SIZE < file.size; seq++) {
    await check(
      await fetch(`/api/files/${id}?seq=${seq}`, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: file.slice(seq * CHUNK_SIZE, (seq + 1) * CHUNK_SIZE),
      })
    );
  }
}

/** 逐一上傳，回傳沒傳成功的說明（空陣列代表全部成功） */
export async function uploadFiles(files: File[], owner: FileOwner): Promise<string[]> {
  const failed: string[] = [];
  for (const file of files) {
    try {
      await uploadOne(file, owner);
    } catch (e) {
      failed.push(`${file.name}：${e instanceof Error ? e.message : "上傳失敗"}`);
    }
  }
  return failed;
}
