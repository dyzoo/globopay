"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const PROVIDERS = [
  ["/logos/logos-01.png?v=2", "M-Pesa"],
  ["/logos/logos-02.png?v=2", "Mixx by Yas"],
  ["/logos/logos-03.png?v=2", "Airtel Money"],
  ["/logos/logos-04.png?v=2", "HaloPesa"],
] as const;

export function ProviderCarousel() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`logo-carousel${visible ? " is-visible" : ""}`}>
      <div className="logo-track">
        {[...PROVIDERS, ...PROVIDERS].map(([src, alt], i) => (
          <div className="logo-tile" key={`${src}-${i}`}>
            <Image
              src={src}
              alt={i < PROVIDERS.length ? alt : ""}
              width={1181}
              height={665}
              sizes="120px"
              unoptimized
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
