import { useCallback, useEffect, useState } from 'react';

export type SpeechStatus = 'idle' | 'speaking' | 'paused';

const SPEECH_LANGUAGE = 'es-ES';

function getSynthesis(): SpeechSynthesis | undefined {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : undefined;
}

export interface SpeechControls {
  readonly isSupported: boolean;
  readonly status: SpeechStatus;
  readonly speak: (text: string) => void;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly stop: () => void;
}

/** Reads text aloud in Spanish with the browser's own voices, no external service. */
export function useSpeechSynthesis(): SpeechControls {
  const synthesis = getSynthesis();
  const [status, setStatus] = useState<SpeechStatus>('idle');

  // Leaving the screen must not leave the guide talking.
  useEffect(() => () => synthesis?.cancel(), [synthesis]);

  const speak = useCallback(
    (text: string) => {
      if (synthesis === undefined) {
        return;
      }
      synthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LANGUAGE;
      utterance.onend = () => {
        setStatus('idle');
      };
      utterance.onerror = () => {
        setStatus('idle');
      };
      synthesis.speak(utterance);
      setStatus('speaking');
    },
    [synthesis],
  );

  return {
    isSupported: synthesis !== undefined,
    status,
    speak,
    pause: () => {
      synthesis?.pause();
      setStatus('paused');
    },
    resume: () => {
      synthesis?.resume();
      setStatus('speaking');
    },
    stop: () => {
      synthesis?.cancel();
      setStatus('idle');
    },
  };
}
