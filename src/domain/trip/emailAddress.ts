// Deliberately loose: Google is the final judge; this only catches obvious typos before asking it.
const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Whether text looks like an email address, so the share form can complain before calling Google. */
export function isValidEmailAddress(text: string): boolean {
  return EMAIL_ADDRESS_PATTERN.test(text.trim());
}
