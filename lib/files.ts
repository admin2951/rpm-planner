/** 附件的共用設定：前端切塊、後端檢查都用同一組數字 */

/** 一塊的大小。Vercel 單次請求上限 4.5MB，留一點餘裕 */
export const CHUNK_SIZE = 3 * 1024 * 1024;
/** 單一檔案上限 */
export const MAX_FILE_SIZE = 20 * 1024 * 1024;
/** 全部檔案加起來的上限：Supabase 免費資料庫只有 500MB，滿了整個系統會不能寫入 */
export const MAX_TOTAL_SIZE = 200 * 1024 * 1024;

export type FileInfo = { id: string; name: string; size: number };

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
