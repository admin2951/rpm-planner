"use client";

import { useRef, useState } from "react";
import { saveTaskAction } from "@/app/actions/tasks";
import { TaskForm } from "@/components/task-form";

/** 記一件小事：打一行按 Enter。需要備註或檔案時才展開完整表單 */
export function QuickAdd({ date }: { date: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [full, setFull] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (full !== null) {
    return (
      <div className="bg-white p-4">
        <TaskForm defaultTitle={full} defaultDate={date} onDone={() => setFull(null)} />
      </div>
    );
  }

  return (
    <div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          // 中文輸入法選字的 Enter 不會觸發送出；空白就當沒按
          if (pending || !inputRef.current?.value.trim()) return;
          setPending(true);
          setError("");
          try {
            const res = await saveTaskAction(new FormData(form));
            if (res.error) setError(res.error);
            else form.reset();
          } catch {
            setError("沒有存成功，請檢查網路後再試一次");
          } finally {
            setPending(false);
            inputRef.current?.focus(); // 可以接著打下一件
          }
        }}
        className="flex bg-white"
      >
        <input type="hidden" name="dueDate" value={date} />
        <input
          ref={inputRef}
          name="title"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="記一件小事，按 Enter"
          aria-label="記一件小事"
          className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-sm text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={pending}
          className="bg-sage-dark px-5 text-sm font-bold text-white hover:bg-moss disabled:opacity-60"
        >
          記下
        </button>
      </form>
      <button
        type="button"
        onClick={() => setFull(inputRef.current?.value ?? "")}
        className="mt-1.5 text-xs text-muted underline underline-offset-4 hover:text-ink"
      >
        要加備註或檔案
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
