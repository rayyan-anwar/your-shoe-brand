"use client";
import { useEffect, useRef, useState } from "react";

/** Debounces the catalogue GET navigation; filters still submit normally. */
export default function DebouncedSearchInput({ defaultValue = "" }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const timer = window.setTimeout(() => input.current?.form?.requestSubmit(), 450);
    return () => window.clearTimeout(timer);
  }, [value]);
  return <input ref={input} id="q" name="q" type="search" placeholder="Search shoes, brands or SKU" value={value} onChange={(event) => setValue(event.target.value)} autoComplete="off" />;
}
