import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { es } from '../shared/i18n';
import { App } from './App';

describe('App', () => {
  it('renders the trips home heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: es.home.title })).toBeInTheDocument();
  });
});
