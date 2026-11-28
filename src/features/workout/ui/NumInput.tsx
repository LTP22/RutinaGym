import { forwardRef, useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { fmt, num } from "@/core/lib/format";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number | null;
  /** Every keystroke (parsed). */
  onValue?: (v: number | null) => void;
  /** When the user finishes editing (blur / enter). */
  onCommit?: (v: number | null) => void;
};
/**
 * Number field that keeps exactly what the user types ("62," stays "62," while typing) and only
 * reformats when not focused. Accepts comma or dot decimals.
 */
export const NumInput = forwardRef<HTMLInputElement, Props>(function NumInput({ value, onValue, onCommit, onFocus, onBlur, ...rest }, ref) {
  const [text, setText] = useState(fmt(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(fmt(value)); }, [value]);
  return (
    <input
      ref={ref}
      {...rest}
      value={text}
      onFocus={(e) => { focused.current = true; e.currentTarget.select(); onFocus?.(e); }}
      onChange={(e) => { setText(e.target.value); onValue?.(num(e.target.value)); }}
      onBlur={(e) => {
        focused.current = false;
        const v = num(text);
        setText(fmt(v));
        onCommit?.(v);
        onBlur?.(e);
      }}
    />
  );
});
