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

export function PlusIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M12 5v14M5 12h14" />
    </LineIcon>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M5 12h14" />
    </LineIcon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </LineIcon>
  );
}

/** Warning circle, from the Shop design's minimum-order message. */
export function AlertIcon(props: IconProps) {
  return (
    <LineIcon strokeWidth={2} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 16.5v.5" />
    </LineIcon>
  );
}

/** Warning triangle, from the admin low-stock banner. */
export function WarningIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v5M12 18v.5" />
    </LineIcon>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <LineIcon strokeWidth={2} {...props}>
      <path d="M15 5l-7 7 7 7" />
    </LineIcon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <LineIcon strokeWidth={2} {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </LineIcon>
  );
}
