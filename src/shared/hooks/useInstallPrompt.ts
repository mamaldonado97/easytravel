import { useEffect, useState } from 'react';

/** The non-standard event Chrome and Edge fire when the app can be installed. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_STORAGE_KEY = 'easytravel.installPromptDismissed';
const IOS_DEVICE_PATTERN = /iPhone|iPad|iPod/;
// Chrome, Firefox, Edge, Opera, the Google app and the in-app browsers of Facebook, Instagram
// and Line: on iOS only Safari offers "Add to Home Screen", so these must send the user there.
const IOS_OTHER_BROWSER_PATTERN = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//;
const SAFARI_PATTERN = /Safari\//;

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

/** In-app web views (WhatsApp, Gmail…) leave "Safari/" out of their user agent. */
function isIosSafari(): boolean {
  const userAgent = navigator.userAgent;
  return SAFARI_PATTERN.test(userAgent) && !IOS_OTHER_BROWSER_PATTERN.test(userAgent);
}

function wasDismissed(): boolean {
  return localStorage.getItem(DISMISSED_STORAGE_KEY) === 'true';
}

export type InstallOption = 'none' | 'browserPrompt' | 'iosInstructions' | 'iosOpenInSafari';

/**
 * How the app can be installed here: Chrome/Android offer a prompt the app
 * can trigger; iOS needs the user to use Safari's share menu, so any other
 * iOS browser is asked to open the app in Safari first.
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
      option = isIosSafari() ? 'iosInstructions' : 'iosOpenInSafari';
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
