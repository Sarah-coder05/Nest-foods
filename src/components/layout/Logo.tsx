import Image from "next/image";
import logoMark from "@/assets/brand/logo-mark.png";

/**
 * The Nest Foods logo: the leaf mark with the business name underneath,
 * as in the original (docs/brand/logo.png).
 */
export function Logo({
  businessName,
  tone = "light",
}: {
  businessName: string;
  /** "dark" for use on a dark background, such as the admin menu. */
  tone?: "light" | "dark";
}) {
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
        }`}>
        {businessName}
      </span>
    </span>
  );
}
