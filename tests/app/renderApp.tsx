import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { App, appRoutes, createAppDependencies } from '../../src/app';
import { EasyTravelDatabase } from '../../src/infrastructure/storage';
import type { FakeGoogle, FakeGoogleAuth, FakePicker } from '../fakes/fakeGoogle';

export function createTestDatabase(): EasyTravelDatabase {
  return new EasyTravelDatabase(`test-${crypto.randomUUID()}`);
}

interface RenderAppOptions {
  readonly database?: EasyTravelDatabase;
  /** With both, the app runs with "Google" configured; without, it is device-only. */
  readonly google?: {
    readonly auth: FakeGoogleAuth;
    readonly api: FakeGoogle;
    readonly picker?: FakePicker;
  };
}

/** Renders the whole app at `initialPath`, on its own empty (or given) IndexedDB. */
export function renderApp(initialPath: string, options: RenderAppOptions = {}) {
  const database = options.database ?? createTestDatabase();
  const dependencies = createAppDependencies({
    database,
    googleConfig: undefined,
    ...(options.google === undefined
      ? {}
      : {
          googleAuth: options.google.auth,
          googleGateways: options.google.api.gateways,
          ...(options.google.picker === undefined ? {} : { googlePicker: options.google.picker }),
        }),
  });
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] });
  render(<App dependencies={dependencies} router={router} />);
  return { router, dependencies, database };
}
