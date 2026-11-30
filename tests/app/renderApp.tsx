import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { App, appRoutes, createAppDependencies } from '../../src/app';
import type { AccountServices } from '../../src/infrastructure/firebase';
import { EasyTravelDatabase } from '../../src/infrastructure/storage';

export function createTestDatabase(): EasyTravelDatabase {
  return new EasyTravelDatabase(`test-${crypto.randomUUID()}`);
}

interface RenderAppOptions {
  readonly database?: EasyTravelDatabase;
  /** v2 accounts; without them the app runs without the welcome screen, as when Firebase is not set up. */
  readonly accountServices?: AccountServices;
}

/** Renders the whole app at `initialPath`, on its own empty (or given) IndexedDB. */
export function renderApp(initialPath: string, options: RenderAppOptions = {}) {
  const database = options.database ?? createTestDatabase();
  const dependencies = createAppDependencies({
    database,
    accountServices: options.accountServices,
  });
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] });
  render(<App dependencies={dependencies} router={router} />);
  return { router, dependencies, database };
}
