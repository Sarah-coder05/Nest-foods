import Image from "next/image";

/**
 * A product or marketing photo. Until the owners upload a real photo,
 * shows a tinted box with a label, as in the design.
 */
export function PhotoSlot({
  src,
  alt,
  placeholder,
  sizes,
  className = "",
  tone = "photo",
  preload = false,
}: {
  src: string | null;
  alt: string;
  /** Text shown in the empty slot, for example "1L bottle photo". */
  placeholder: string;
  sizes: string;
  /** Size, shape and corners, for example "aspect-square rounded-[12px]". */
  className?: string;
  tone?: "photo" | "tint";
  preload?: boolean;
}) {
  const bg = tone === "tint" ? "bg-tint" : "bg-photo";

  return (
    <div className={`relative overflow-hidden ${bg} ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm font-semibold text-palm-hover">
          {placeholder}
        </div>
      )}
    </div>
  );
}
