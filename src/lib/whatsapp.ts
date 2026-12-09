/** Link that opens a WhatsApp chat with a pre-filled message. */
export function whatsappLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Turn a Nigerian phone number into WhatsApp's format, for example
 * "0803 123 4567" → "2348031234567". Returns "" if it doesn't look valid.
 */
export function toWhatsAppNumber(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) digits = `234${digits.slice(1)}`;
  return /^234\d{10}$/.test(digits) ? digits : "";
}
