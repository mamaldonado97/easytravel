import { es } from '../shared/i18n';

export function App() {
  return (
    <main className="app-shell">
      <h1>{es.home.title}</h1>
      <p>{es.home.emptyState}</p>
    </main>
  );
}
