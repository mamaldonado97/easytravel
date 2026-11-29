import { z } from 'zod';
import { fail, succeed, type Result } from '../../shared/lib';
import type { AccessTokenSource } from './googleApiClient';

const GOOGLE_API_SCRIPT_URL = 'https://apis.google.com/js/api.js';
const PICKED_ACTION = 'picked';
const CANCELLED_ACTION = 'cancel';
const PICKER_LOCALE = 'es';

export type PickFailure = 'cancelled' | 'unavailable' | 'notConnected';

/** Lets the user choose one Google Sheet; choosing it grants the app `drive.file` access to it. */
export interface SpreadsheetPicker {
  pickSpreadsheet(texts: {
    readonly title: string;
    readonly sharedWithMeLabel: string;
  }): Promise<Result<string, PickFailure>>;
}

export interface GooglePickerConfig {
  readonly apiKey: string;
  /** The Cloud project number; Picker uses it to grant the app access to the chosen file. */
  readonly appId: string;
  readonly getAccessToken: AccessTokenSource;
}

const pickerResponseSchema = z.object({
  action: z.string(),
  docs: z.array(z.object({ id: z.string() })).optional(),
});

/** The chainable builders of the Picker library, typed only as far as the app uses them. */
interface DocsView {
  setOwnedByMe(isOwnedByMe: boolean): DocsView;
  setLabel(label: string): DocsView;
}

interface PickerBuilder {
  addView(view: DocsView): PickerBuilder;
  setOAuthToken(token: string): PickerBuilder;
  setDeveloperKey(key: string): PickerBuilder;
  setAppId(appId: string): PickerBuilder;
  setLocale(locale: string): PickerBuilder;
  setTitle(title: string): PickerBuilder;
  setCallback(callback: (response: unknown) => void): PickerBuilder;
  build(): { setVisible(isVisible: boolean): void };
}

interface PickerLibrary {
  readonly DocsView: new (viewId: unknown) => DocsView;
  readonly PickerBuilder: new () => PickerBuilder;
  readonly ViewId: { readonly SPREADSHEETS: unknown };
}

function readPath(root: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (current, key) =>
      typeof current === 'object' && current !== null ? Reflect.get(current, key) : undefined,
    root,
  );
}

function findPickerLibrary(): PickerLibrary | undefined {
  const library = readPath(window, ['google', 'picker']);
  const hasBuilders =
    typeof readPath(library, ['PickerBuilder']) === 'function' &&
    typeof readPath(library, ['DocsView']) === 'function';
  return hasBuilders ? (library as PickerLibrary) : undefined;
}

let libraryLoading: Promise<PickerLibrary | undefined> | undefined;

function loadPickerLibrary(): Promise<PickerLibrary | undefined> {
  libraryLoading ??= new Promise((resolve) => {
    const loadPicker = () => {
      const load = readPath(window, ['gapi', 'load']);
      if (typeof load !== 'function') {
        resolve(undefined);
        return;
      }
      (load as (name: string, options: { callback: () => void; onerror: () => void }) => void)(
        'picker',
        {
          callback: () => {
            resolve(findPickerLibrary());
          },
          onerror: () => {
            resolve(undefined);
          },
        },
      );
    };
    if (readPath(window, ['gapi', 'load']) !== undefined) {
      loadPicker();
      return;
    }
    const script = document.createElement('script');
    script.src = GOOGLE_API_SCRIPT_URL;
    script.async = true;
    script.onload = loadPicker;
    script.onerror = () => {
      libraryLoading = undefined;
      resolve(undefined);
    };
    document.head.append(script);
  });
  return libraryLoading;
}

/** Google Picker showing the user's Sheets, starting with the ones shared with them. */
export function createGooglePicker(config: GooglePickerConfig): SpreadsheetPicker {
  void loadPickerLibrary();
  return {
    pickSpreadsheet: async ({ title, sharedWithMeLabel }) => {
      const accessToken = await config.getAccessToken();
      if (accessToken === undefined) {
        return fail('notConnected');
      }
      const library = findPickerLibrary() ?? (await loadPickerLibrary());
      if (library === undefined) {
        return fail('unavailable');
      }
      return new Promise((resolve) => {
        const sharedWithMe = new library.DocsView(library.ViewId.SPREADSHEETS)
          .setOwnedByMe(false)
          .setLabel(sharedWithMeLabel);
        const allSpreadsheets = new library.DocsView(library.ViewId.SPREADSHEETS);
        new library.PickerBuilder()
          .addView(sharedWithMe)
          .addView(allSpreadsheets)
          .setOAuthToken(accessToken)
          .setDeveloperKey(config.apiKey)
          .setAppId(config.appId)
          .setLocale(PICKER_LOCALE)
          .setTitle(title)
          .setCallback((response) => {
            const parsed = pickerResponseSchema.safeParse(response);
            if (!parsed.success) {
              return;
            }
            const pickedId = parsed.data.docs?.[0]?.id;
            if (parsed.data.action === PICKED_ACTION && pickedId !== undefined) {
              resolve(succeed(pickedId));
            } else if (parsed.data.action === CANCELLED_ACTION) {
              resolve(fail('cancelled'));
            }
          })
          .build()
          .setVisible(true);
      });
    },
  };
}
