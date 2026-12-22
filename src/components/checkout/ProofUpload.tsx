"use client";

import { startTransition, useActionState, useState } from "react";
import { FormError, submitClass } from "@/components/auth/fields";
import { uploadTransferProof, type ProofState } from "@/lib/actions/checkout";

const initial: ProofState = { status: "idle" };

/**
 * Shrink a photo before sending it, so it uploads quickly on slow data:
 * at most 1600px on the long side, as JPEG. Falls back to the original.
 */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "transfer.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** "Upload your payment screenshot" on the customer's order page. */
export function ProofUpload({ token, alreadySent }: { token: string; alreadySent: boolean }) {
  const [state, action, pending] = useActionState(uploadTransferProof, initial);
  const [preparing, setPreparing] = useState(false);
  // Set to the current result when the customer chooses to send another screenshot.
  const [replacingFrom, setReplacingFrom] = useState<ProofState | null>(null);
  const sent = state.status === "done" || (state.status === "idle" && alreadySent);

  if (sent && replacingFrom !== state) {
    return (
      <div className="flex flex-col gap-2 rounded-[12px] bg-leaf-soft px-3.5 py-3 text-[15px] leading-[1.5] text-leaf">
        <b>We have your payment screenshot.</b>
        <span className="text-ink">
          We confirm your order as soon as we see the money in our account. This page updates when we do.
        </span>
        <button
          type="button"
          onClick={() => setReplacingFrom(state)}
          className="min-h-11 cursor-pointer self-start text-sm font-semibold text-leaf underline"
        >
          Send a different screenshot
        </button>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("proof");
    if (file instanceof File && file.size > 0) {
      setPreparing(true);
      form.set("proof", await shrink(file));
      setPreparing(false);
    }
    startTransition(() => action(form));
  }

  const busy = preparing || pending;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <label htmlFor="proof" className="text-sm font-semibold">
        Screenshot of your transfer
      </label>
      <input
        id="proof"
        name="proof"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required
        className="block w-full text-[15px] file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-[10px] file:border file:border-line-strong file:bg-white file:px-4 file:font-semibold"
      />
      <FormError message={state.status === "error" ? state.message : null} />
      <button type="submit" disabled={busy} className={submitClass}>
        {busy ? "Sending" : "Send screenshot"}
      </button>
    </form>
  );
}
