import Image from "next/image";
import logoMark from "@/assets/brand/logo-mark.png";

/**
 * The Nest Foods logo. Originals in docs/brand/:
 * - "full" (default): the leaf mark with the business name underneath (logo.png)
 * - "mark": the leaf mark on its own, for tight spaces (logo-mark.png)
 */
export function Logo({
  businessName,
  variant = "full",
  tone = "light",
}: {
  businessName: string;
  variant?: "full" | "mark";
  /** "dark" for use on a dark background, such as the admin menu. */
  tone?: "light" | "dark";
}) {
  if (variant === "mark") {
    return (
      <Image
        src={logoMark}
        alt={businessName}
        height={32}
        preload
        className="h-8 w-auto"
      />
    );
  }

  return (
    <span className="flex flex-col items-center gap-0.5">
      <Image
        src={logoMark}
        alt=""
        height={32}
        preload
        className="h-7 w-auto md:h-8"
      />
      <span
        className={`font-display text-[15px] leading-none font-extrabold md:text-base ${
          tone === "dark" ? "text-white" : "text-logo"
        }`}
      >
        {businessName}
      </span>
    </span>
  );
}
