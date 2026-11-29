import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createDriveGateway,
  createGoogleApiClient,
  createGooglePicker,
  DRIVE_API_BASE_URL,
} from '../../src/infrastructure/google';

const server = setupServer();
const bodies: unknown[] = [];
const urls: URL[] = [];

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  bodies.length = 0;
  urls.length = 0;
  vi.unstubAllGlobals();
});
afterAll(() => {
  server.close();
});

const drive = createDriveGateway(createGoogleApiClient(() => Promise.resolve('test-token')));

describe('Drive sharing', () => {
  it('gives a user access by email and asks Google to notify them', async () => {
    server.use(
      http.post(`${DRIVE_API_BASE_URL}/abc/permissions`, async ({ request }) => {
        urls.push(new URL(request.url));
        bodies.push(await request.json());
        return HttpResponse.json({ id: 'permission-1' });
      }),
    );
    expect(
      await drive.shareFile({ fileId: 'abc', emailAddress: 'ana@gmail.com', role: 'writer' }),
    ).toEqual({
      ok: true,
      value: undefined,
    });
    expect(bodies[0]).toEqual({ type: 'user', role: 'writer', emailAddress: 'ana@gmail.com' });
    expect(urls[0]?.searchParams.get('sendNotificationEmail')).toBe('true');
  });

  it('reports an email Google rejects as a bad request', async () => {
    server.use(
      http.post(
        `${DRIVE_API_BASE_URL}/abc/permissions`,
        () => new HttpResponse(null, { status: 400 }),
      ),
    );
    expect(await drive.shareFile({ fileId: 'abc', emailAddress: 'x', role: 'reader' })).toEqual({
      ok: false,
      error: 'badRequest',
    });
  });

  it('lists the people with access, leaving out links and groups', async () => {
    server.use(
      http.get(`${DRIVE_API_BASE_URL}/abc/permissions`, () =>
        HttpResponse.json({
          permissions: [
            { type: 'user', role: 'owner', emailAddress: 'yo@gmail.com', displayName: 'Yo' },
            { type: 'user', role: 'reader', emailAddress: 'ana@gmail.com' },
            { type: 'user', role: 'commenter', emailAddress: 'luis@gmail.com' },
            { type: 'anyone', role: 'reader' },
          ],
        }),
      ),
    );
    expect(await drive.listPermissions('abc')).toEqual({
      ok: true,
      value: [
        { emailAddress: 'yo@gmail.com', displayName: 'Yo', role: 'owner' },
        { emailAddress: 'ana@gmail.com', displayName: undefined, role: 'reader' },
        { emailAddress: 'luis@gmail.com', displayName: undefined, role: 'other' },
      ],
    });
  });

  it('tells whether a file is shared', async () => {
    server.use(http.get(`${DRIVE_API_BASE_URL}/abc`, () => HttpResponse.json({ shared: true })));
    expect(await drive.isFileShared('abc')).toEqual({ ok: true, value: true });
    server.use(
      http.get(`${DRIVE_API_BASE_URL}/abc`, () => new HttpResponse(null, { status: 404 })),
    );
    expect(await drive.isFileShared('abc')).toEqual({ ok: false, error: 'notFound' });
  });
});

describe('Google Picker', () => {
  type PickerCallback = (response: unknown) => void;
  let pickerCallback: PickerCallback | undefined;
  const builderCalls: Record<string, unknown> = {};
  const views: { ownedByMe?: boolean; label?: string }[] = [];

  function installPickerLibrary() {
    pickerCallback = undefined;
    class DocsView {
      readonly settings: { ownedByMe?: boolean; label?: string } = {};
      constructor() {
        views.push(this.settings);
      }
      setOwnedByMe(isOwnedByMe: boolean) {
        this.settings.ownedByMe = isOwnedByMe;
        return this;
      }
      setLabel(label: string) {
        this.settings.label = label;
        return this;
      }
    }
    class PickerBuilder {
      private record(name: string, value: unknown) {
        builderCalls[name] = value;
        return this;
      }
      addView() {
        return this;
      }
      setOAuthToken(token: string) {
        return this.record('token', token);
      }
      setDeveloperKey(key: string) {
        return this.record('key', key);
      }
      setAppId(appId: string) {
        return this.record('appId', appId);
      }
      setLocale(locale: string) {
        return this.record('locale', locale);
      }
      setTitle(title: string) {
        return this.record('title', title);
      }
      setCallback(callback: PickerCallback) {
        pickerCallback = callback;
        return this;
      }
      build() {
        return { setVisible: (isVisible: boolean) => this.record('visible', isVisible) };
      }
    }
    vi.stubGlobal('gapi', {
      load: (_name: string, options: { callback: () => void }) => {
        options.callback();
      },
    });
    vi.stubGlobal('google', {
      picker: { DocsView, PickerBuilder, ViewId: { SPREADSHEETS: 'spreadsheets' } },
    });
  }

  const texts = { title: 'Elige el Sheet', sharedWithMeLabel: 'Compartidos conmigo' };

  it('opens on the Sheets shared with me and returns the chosen file', async () => {
    installPickerLibrary();
    const picker = createGooglePicker({
      apiKey: 'api-key',
      appId: '1234',
      getAccessToken: () => Promise.resolve('token-1'),
    });
    const picking = picker.pickSpreadsheet(texts);
    await vi.waitFor(() => {
      expect(pickerCallback).toBeDefined();
    });
    expect(builderCalls).toMatchObject({
      token: 'token-1',
      key: 'api-key',
      appId: '1234',
      locale: 'es',
      visible: true,
    });
    expect(views[0]).toEqual({ ownedByMe: false, label: 'Compartidos conmigo' });
    pickerCallback?.({ action: 'loaded' });
    pickerCallback?.({ action: 'picked', docs: [{ id: 'sheet-9' }] });
    expect(await picking).toEqual({ ok: true, value: 'sheet-9' });
  });

  it('reports a cancelled picker', async () => {
    installPickerLibrary();
    const picker = createGooglePicker({
      apiKey: 'k',
      appId: '1',
      getAccessToken: () => Promise.resolve('t'),
    });
    const picking = picker.pickSpreadsheet(texts);
    await vi.waitFor(() => {
      expect(pickerCallback).toBeDefined();
    });
    pickerCallback?.('not an object');
    pickerCallback?.({ action: 'cancel' });
    expect(await picking).toEqual({ ok: false, error: 'cancelled' });
  });

  it('needs a Google connection', async () => {
    installPickerLibrary();
    const picker = createGooglePicker({
      apiKey: 'k',
      appId: '1',
      getAccessToken: () => Promise.resolve(undefined),
    });
    expect(await picker.pickSpreadsheet(texts)).toEqual({ ok: false, error: 'notConnected' });
  });
});
