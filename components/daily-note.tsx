"use client";

import { useActionState } from "react";
import { upsertDailyNoteAction } from "@/app/actions/daily-notes";
import type { ActionState } from "@/app/actions/auth";

export function DailyNote({ dateKey, content }: { dateKey: string; content: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(upsertDailyNoteAction, {});
  return (
    <form action={action} className="space-y-2.5 bg-white p-4">
      <input type="hidden" name="date" value={dateKey} />
      <textarea
        name="content"
        rows={8}
        defaultValue={content}
        placeholder="今天做了什麼？開了什麼會？想到什麼都可以寫。"
        aria-label="這天的紀錄"
        className="block w-full border border-clay bg-white px-3 py-2.5 text-sm leading-relaxed text-ink outline-none placeholder:text-muted/70 focus:border-ink [field-sizing:content] min-h-[11rem]"
      />
      <div className="flex items-center justify-end gap-3">
        <span role="status" className={"text-xs " + (state.error ? "text-red-600" : "text-muted")}>
          {!pending && (state.error ?? state.message)}
        </span>
        <button
          type="submit"
          disabled={pending}
          className="bg-sage-dark px-6 py-2 text-sm font-bold text-white hover:bg-moss disabled:opacity-60"
        >
          {pending ? "儲存中…" : "儲存"}
        </button>
      </div>
    </form>
  );
}
