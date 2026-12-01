import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TabLinks, type TabLink } from './TabLinks';

const DAY_COUNT = 7;
const TAB_WIDTH = 100;
const ROW_WIDTH = 300;

const tabs: TabLink[] = Array.from({ length: DAY_COUNT }, (_, index) => ({
  to: `/viaje/t/dia/${String(index + 1)}`,
  label: `Día ${String(index + 1)}`,
}));

function CurrentPath() {
  return <output aria-label="Ruta">{useLocation().pathname}</output>;
}

function renderDayTabs(initialDay: number) {
  return render(
    <MemoryRouter initialEntries={[`/viaje/t/dia/${String(initialDay)}`]}>
      <Routes>
        <Route
          path="/viaje/t/dia/:day"
          element={
            <>
              <TabLinks label="Días del viaje" tabs={tabs} />
              <CurrentPath />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

function getRow() {
  return screen.getByRole('tablist', { name: 'Días del viaje' });
}

// jsdom has no layout: each tab is laid out as 100px wide, side by side, in a 300px row.
const scrollPositions = new WeakMap<Element, number>();

function fakeLayout() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const index = tabs.findIndex((tab) => this.getAttribute('href') === tab.to);
    const left =
      index === -1
        ? 0
        : index * TAB_WIDTH - (scrollPositions.get(this.parentElement as Element) ?? 0);
    return DOMRect.fromRect({
      x: left,
      y: 0,
      width: index === -1 ? ROW_WIDTH : TAB_WIDTH,
      height: 44,
    });
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(ROW_WIDTH);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(DAY_COUNT * TAB_WIDTH);
  vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockImplementation(function (this: Element) {
    return scrollPositions.get(this) ?? 0;
  });
  vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(function (
    this: Element,
    value: number,
  ) {
    scrollPositions.set(this, value);
  });
}

function fakeReducedMotion(isReduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: isReduced, media: query }));
}

beforeEach(() => {
  fakeLayout();
});

// The tests replace scrollTo to watch it; the real one (if jsdom has it) comes back after each.
const originalScrollTo = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTo');

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalScrollTo === undefined) {
    Reflect.deleteProperty(Element.prototype, 'scrollTo');
  } else {
    Object.defineProperty(Element.prototype, 'scrollTo', originalScrollTo);
  }
});

describe('TabLinks', () => {
  it('is a tab list with the current day selected and the only one in the tab order', () => {
    renderDayTabs(3);
    const dayTabs = within(getRow()).getAllByRole('tab');
    expect(dayTabs).toHaveLength(DAY_COUNT);
    expect(within(getRow()).getByRole('tab', { selected: true })).toHaveTextContent('Día 3');
    expect(dayTabs.filter((tab) => tab.getAttribute('tabindex') === '0')).toHaveLength(1);
  });

  it('opens with the current day centred, at once, and fades the edges with hidden days', () => {
    fakeReducedMotion(false);
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    renderDayTabs(4);

    // Day 4 starts at 300px; centred in a 300px row it leaves 100px each side: scroll 200.
    expect(getRow().scrollLeft).toBe(200);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(getRow().parentElement?.className).toMatch(/tabRowHiddenStart/);
    expect(getRow().parentElement?.className).toMatch(/tabRowHiddenEnd/);
  });

  it('keeps the last day against the edge and stops fading that side', () => {
    renderDayTabs(7);
    expect(getRow().scrollLeft).toBe(400);
    expect(getRow().parentElement?.className).not.toMatch(/tabRowHiddenEnd/);
  });

  it('animates when changing day within the screen, unless motion is reduced', () => {
    fakeReducedMotion(false);
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    renderDayTabs(2);
    fireEvent.click(within(getRow()).getByRole('tab', { name: 'Día 5' }));
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
  });

  it('jumps without animation when motion is reduced', () => {
    fakeReducedMotion(true);
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    renderDayTabs(2);
    fireEvent.click(within(getRow()).getByRole('tab', { name: 'Día 5' }));
    expect(scrollTo).not.toHaveBeenCalled();
    expect(getRow().scrollLeft).toBe(300);
  });

  it('moves between days with the arrow keys, Home and End', () => {
    renderDayTabs(3);
    fireEvent.keyDown(getRow(), { key: 'ArrowRight' });
    expect(screen.getByRole('status', { name: 'Ruta' })).toHaveTextContent('/viaje/t/dia/4');
    expect(within(getRow()).getByRole('tab', { name: 'Día 4' })).toHaveFocus();
    expect(within(getRow()).getByRole('tab', { selected: true })).toHaveTextContent('Día 4');

    fireEvent.keyDown(getRow(), { key: 'End' });
    expect(screen.getByRole('status', { name: 'Ruta' })).toHaveTextContent('/viaje/t/dia/7');
    fireEvent.keyDown(getRow(), { key: 'Home' });
    expect(within(getRow()).getByRole('tab', { name: 'Día 1' })).toHaveFocus();
  });
});
