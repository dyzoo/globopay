"use client";
import { useEffect, useState } from "react";

function HighlightedText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const regex = /\b(money|customer)\b/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text))) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    parts.push(<span key={match.index} className="hl-word">{match[0]}</span>);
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
    const t = setTimeout(() => {
      setCurrent(0);
      setCount(0);
    }, 900);
    return () => clearTimeout(t);
  }, [count, current, phrases]);

  const displayed = phrases[current].slice(0, count);
  return <>{displayed ? <HighlightedText text={displayed} /> : null}</>;
}
