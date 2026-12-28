"use client";
import { useEffect, useState } from "react";

export function Typewriter({ phrases }: { phrases: string[] }) {
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const full = phrases[current];
    if (count < full.length) {
      const t = setTimeout(() => setCount(c => c + 1), 45);
      return () => clearTimeout(t);
    }
    if (current < phrases.length - 1) {
      const t = setTimeout(() => {
        setCurrent(c => c + 1);
        setCount(0);
      }, 900);
      return () => clearTimeout(t);
    }
  }, [count, current, phrases]);

  return <>{phrases[current].slice(0, count)}</>;
}
