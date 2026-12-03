import { useState } from 'react';

export type CopyStatus = 'idle' | 'copied' | 'failed';

/** Copies text with the Clipboard API and reports whether it worked (also as its result). */
export function useCopyToClipboard() {
  const [status, setStatus] = useState<CopyStatus>('idle');
  async function copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      return true;
    } catch {
      setStatus('failed');
      return false;
    }
  }
  return { status, copy };
}
