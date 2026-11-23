/**
 * 把文字裡的網址變成可以點的連結（開新分頁），其他文字照原樣顯示並保留換行。
 * 只認 http:// 與 https:// 開頭的網址；React 會跳脫其餘文字，不會被當成 HTML。
 */
const URL_RE = /(https?:\/\/[^\s<>"'，。、；！？「」（）]+)/g;
// 網址結尾常常黏著句點、逗號或括號，這些不算網址的一部分
const TRAILING = /[.,;:!?)\]}'"]+$/;

export function LinkifiedText({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(URL_RE);
  return (
    <span className={"whitespace-pre-wrap break-words " + className}>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part; // split 帶括號時，奇數位置才是網址
        const tail = part.match(TRAILING)?.[0] ?? "";
        const url = tail ? part.slice(0, -tail.length) : part;
        return (
          <span key={i}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="break-all text-sage-dark underline underline-offset-2 hover:text-sage"
            >
              {url}
            </a>
            {tail}
          </span>
        );
      })}
    </span>
  );
}
