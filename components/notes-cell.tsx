"use client";

import { useEffect, useRef, useState } from "react";
import { LinkifiedText } from "@/components/linkified-text";

/**
 * 表格裡的備註格：
 *  - 平常顯示整段文字（保留換行），網址可以直接點開
 *  - 點空白處進入編輯，變成會自動長高的多行輸入框，Enter 換行
 *  - 離開輸入框就自動儲存（送出所在的表單）
 * 不在編輯時用 hidden input 帶著目前的值，改其他欄位一起送出時不會把備註清掉。
 */
export function NotesCell({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // 伺服器重新整理後（例如別的分頁改過），跟著更新顯示的內容
  useEffect(() => {
    if (!editing) setValue(defaultValue);
  }, [defaultValue, editing]);

  useEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    grow(el);
  }, [editing]);

  if (editing) {
    return (
      <textarea
        ref={ref}
        name="notes"
        value={value}
        rows={1}
        placeholder="備註"
        onChange={(e) => {
          setValue(e.target.value);
          grow(e.target);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const changed = value.trim() !== defaultValue.trim();
          // 先送出（此時輸入框還在表單裡），再切回顯示模式
          if (changed) e.currentTarget.form?.requestSubmit();
          setEditing(false);
        }}
        className="min-w-0 resize-none overflow-hidden rounded border-0 bg-sand/60 px-1 py-1 text-xs leading-relaxed text-ink outline-none"
      />
    );
  }

  return (
    <div className="min-w-0">
      <input type="hidden" name="notes" value={value} />
      <div
        role="button"
        tabIndex={0}
        aria-label="編輯備註"
        onClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setEditing(true);
          }
        }}
        className="min-h-[1.75rem] cursor-text rounded px-1 py-1 text-xs leading-relaxed text-muted hover:bg-sand/60"
      >
        {value.trim() ? (
          <LinkifiedText text={value} />
        ) : (
          <span className="text-muted/60">備註</span>
        )}
      </div>
    </div>
  );
}

function grow(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}
