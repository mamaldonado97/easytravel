import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { App, appRoutes, createAppDependencies } from '../../src/app';
import { EasyTravelDatabase } from '../../src/infrastructure/storage';

export function createTestDatabase(): EasyTravelDatabase {
  return new EasyTravelDatabase(`test-${crypto.randomUUID()}`);
}

/** Renders the whole app at `initialPath`, on its own empty (or given) IndexedDB. */
export function renderApp(initialPath: string, database = createTestDatabase()) {
  const dependencies = createAppDependencies(database);
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] });
  render(<App dependencies={dependencies} router={router} />);
  return { router, dependencies, database };
}
