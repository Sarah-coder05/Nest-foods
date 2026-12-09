import type { SVGProps } from "react";

/** Simple line icons, copied from the approved design (docs/design/). */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function LineIcon({ size = 24, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CartIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" />
      <circle cx="10" cy="20.5" r="1" />
      <circle cx="18" cy="20.5" r="1" />
    </LineIcon>
  );
}

export function DropIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M12 3c-3.5 5-6 8-6 11a6 6 0 0 0 12 0c0-3-2.5-6-6-11z" />
    </LineIcon>
  );
}

export function TruckIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <rect x="3" y="7" width="13" height="10" rx="1" />
      <path d="M16 10h3l2 3v4h-5" />
      <circle cx="7" cy="18" r="1.6" />
      <circle cx="18" cy="18" r="1.6" />
    </LineIcon>
  );
}

export function ShopIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M3 10l9-6 9 6v10H3z" />
      <path d="M9 20v-6h6v6" />
    </LineIcon>
  );
}

export function CardIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
    </LineIcon>
  );
}

export function WhatsAppIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z" />
      <path d="M9 9.5c.3 2.4 2.1 4.2 4.5 4.6l1-1.1 1.8.8" />
    </LineIcon>
  );
}

/** The Nest Foods mark: a palm-oil drop in a red circle. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="18" className="fill-palm" />
      <path
        d="M18 8c-4 6-7 9.5-7 13a7 7 0 0 0 14 0c0-3.5-3-7-7-13z"
        className="fill-flame"
      />
    </svg>
  );
}
