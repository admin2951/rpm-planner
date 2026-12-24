/** 一排按鈕選一個（底層是 radio，鍵盤也能操作） */
export function Choice({
  name,
  options,
  defaultValue,
}: {
  name: string;
  options: readonly (readonly [value: string, label: string])[];
  defaultValue: string;
}) {
  return (
    <div className="flex border border-clay bg-white text-xs">
      {options.map(([value, label]) => (
        <label
          key={value}
          className="cursor-pointer px-3 py-2 text-muted hover:text-ink has-[:checked]:bg-sage-dark has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-2"
        >
          <input
            type="radio"
            name={name}
            value={value}
            defaultChecked={value === defaultValue}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  );
}
