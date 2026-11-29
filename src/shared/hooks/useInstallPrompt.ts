import { useEffect, useState } from 'react';

/** The non-standard event Chrome and Edge fire when the app can be installed. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_STORAGE_KEY = 'easytravel.installPromptDismissed';
const IOS_DEVICE_PATTERN = /iPhone|iPad|iPod/;

function isRunningInstalled(): boolean {
  // Some embedded browsers (and test environments) have no matchMedia at all.
  const isStandaloneDisplay =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  // Safari on iOS reports an installed web app through this non-standard flag instead.
  const isIosStandalone = Reflect.get(navigator, 'standalone') === true;
  return isStandaloneDisplay || isIosStandalone;
}

function isIosDevice(): boolean {
  return IOS_DEVICE_PATTERN.test(navigator.userAgent);
}

function wasDismissed(): boolean {
  return localStorage.getItem(DISMISSED_STORAGE_KEY) === 'true';
}

export type InstallOption = 'none' | 'browserPrompt' | 'iosInstructions';

/**
 * How the app can be installed here: Chrome/Android offer a prompt the app
 * can trigger; iOS needs the user to use Safari's share menu.
 */
export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | undefined>();
  const [isDismissed, setIsDismissed] = useState(wasDismissed);
  const [isInstalled, setIsInstalled] = useState(isRunningInstalled);

  useEffect(() => {
    function capturePrompt(event: Event) {
      // Keep Chrome's own mini-infobar from showing; the app offers its own button.
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    }
    function markInstalled() {
      setIsInstalled(true);
      setPromptEvent(undefined);
    }
    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', markInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', capturePrompt);
      window.removeEventListener('appinstalled', markInstalled);
    };
  }, []);

  let option: InstallOption = 'none';
  if (!isInstalled && !isDismissed) {
    if (promptEvent !== undefined) {
      option = 'browserPrompt';
    } else if (isIosDevice()) {
      option = 'iosInstructions';
    }
  }

  return {
    option,
    install: async () => {
      if (promptEvent === undefined) {
        return;
      }
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setPromptEvent(undefined);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
    },
    dismiss: () => {
      localStorage.setItem(DISMISSED_STORAGE_KEY, 'true');
      setIsDismissed(true);
    },
  };
}
