/** 專案進度：做完幾件／共幾件 */
export function ProgressBar({ done, total }: { done: number; total: number }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-xs text-muted">
      <div className="h-1.5 flex-1 bg-clay">
        <div className="h-full bg-sage" style={{ width: `${percent}%` }} />
      </div>
      <span className="shrink-0">
        {total > 0 ? `完成 ${done}／${total}（${percent}%）` : "還沒有要做的事"}
      </span>
    </div>
  );
}
