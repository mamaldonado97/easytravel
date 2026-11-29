import { useState } from 'react';

export type CopyStatus = 'idle' | 'copied' | 'failed';

/** Copies text with the Clipboard API and reports whether it worked. */
export function useCopyToClipboard() {
  const [status, setStatus] = useState<CopyStatus>('idle');
  async function copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }
  return { status, copy };
}
