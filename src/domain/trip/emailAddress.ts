// Deliberately loose: it only catches obvious typos; the person still has to sign in with that address.
const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Whether text looks like an email address, so the share form can complain before saving it. */
export function isValidEmailAddress(text: string): boolean {
  return EMAIL_ADDRESS_PATTERN.test(text.trim());
}

/** Email addresses identify people on a trip; Google may report them with capitals. */
export function normalizeEmailAddress(text: string): string {
  return text.trim().toLowerCase();
}
