import Image from "next/image";

const LOGO_SRC = {
  dark: "/globo%20dark-01.svg",
  light: "/globo%20light-01.svg",
} as const;

export function Logo({ size = 150, variant = "dark" }: { size?: number; variant?: "dark" | "light" }) {
  const height = Math.round((size * 53) / 232);
  return (
    <Image
      src={LOGO_SRC[variant]}
      alt="GloboPay"
      width={size}
      height={height}
      priority
      style={{ width: size, height: "auto" }}
    />
  );
}
