import { AlertIcon } from "@/components/ui/icons";

export const inputClass =
  "min-h-12 w-full rounded-[10px] border border-line-strong px-3.5 text-base placeholder:text-[#a8a29e] focus:border-ink focus:outline-none";

export const submitClass =
  "flex min-h-12 cursor-pointer items-center justify-center rounded-[12px] bg-palm p-[15px] font-semibold text-white hover:bg-palm-hover disabled:cursor-default disabled:opacity-70";

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm leading-[1.45] text-palm-hover"
    >
      <AlertIcon size={18} className="mt-px flex-none" />
      <span>{message}</span>
    </div>
  );
}
