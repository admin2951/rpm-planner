import { dateKeyToUtcDay } from "@/lib/date";

/** 單行文字：去頭尾空白 */
export function readText(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/** 多行文字：瀏覽器送出時換行會變成 \r\n，統一成 \n；空的回傳 null */
export function readLines(formData: FormData, name: string): string | null {
  return readText(formData, name).replace(/\r\n?/g, "\n") || null;
}

/** 日期欄位 → UTC 午夜；沒填或格式不對回傳 null */
export function readDate(formData: FormData, name: string): Date | null {
  const raw = readText(formData, name);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? dateKeyToUtcDay(raw) : null;
}
