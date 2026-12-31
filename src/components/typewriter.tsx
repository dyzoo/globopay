"use client";
import { useEffect, useRef, useState } from "react";

const HOLD_MS = 6000;

function HighlightedText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const regex = /\b(money|customer)\b/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text))) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    parts.push(
      <span key={match.index} className="hl-word">
        {match[0]}
        <svg className="hl-underline" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 0 2 C 25 10, 75 10, 100 2" />
        </svg>
      </span>
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return <>{parts}</>;
}

export function Typewriter({ phrases }: { phrases: string[] }) {
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);
  const startedAtRef = useRef(0);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [current]);

  useEffect(() => {
    const full = phrases[current];
    if (count < full.length) {
      const t = setTimeout(() => setCount(c => c + 1), 45);
      return () => clearTimeout(t);
    }
    if (phrases.length === 0) return;
    const elapsed = Date.now() - startedAtRef.current;
    const delay = Math.max(0, HOLD_MS - elapsed);
    const t = setTimeout(() => {
      setCurrent(c => (c + 1) % phrases.length);
      setCount(0);
    }, delay);
    return () => clearTimeout(t);
  }, [count, current, phrases]);

  const displayed = phrases[current].slice(0, count);
  return <>{displayed ? <HighlightedText text={displayed} /> : null}</>;
}
