import { getStopId, type Trip, type TripSyncFailure } from '../../domain/trip';
import {
  SECTION_NAMES,
  serializeGridsAsImportText,
  serializeTripToGrids,
  type SectionGrid,
} from '../../schema';
import { fail, succeed, type Result } from '../../shared/lib';
import type {
  CreatedSpreadsheet,
  DriveGateway,
  GoogleApiFailure,
  SheetTab,
  SpreadsheetGateway,
} from '../google';

export interface GoogleGateways {
  readonly sheets: SpreadsheetGateway;
  readonly drive: DriveGateway;
}

const ITINERARY_TAB = 'itinerario';
const DAY_COLUMN = 'dia';
const ORDER_COLUMN = 'orden';
const MAIN_OPTION_COLUMN = 'ref_id';

export function toSyncFailure(failure: GoogleApiFailure): TripSyncFailure {
  switch (failure) {
    case 'notConnected':
    case 'unauthorized':
      return 'notConnected';
    case 'offline':
      return 'offline';
    case 'forbidden':
      return 'forbidden';
    case 'notFound':
      return 'notFound';
    case 'badRequest':
    case 'serverError':
    case 'invalidResponse':
      return 'googleError';
  }
}

export function buildSpreadsheetTitle(trip: Trip): string {
  return `Viaje · ${trip.overview.destination} · ${trip.overview.startDate}`;
}

export function buildSpreadsheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
}

/** Creates the trip's Sheet (ten tabs, header first) and marks it in Drive so it can be found again. */
export async function createTripSpreadsheet(
  google: GoogleGateways,
  trip: Trip,
): Promise<Result<CreatedSpreadsheet, TripSyncFailure>> {
  const tabs = serializeTripToGrids(trip).map((grid) => ({
    title: grid.sectionName,
    rows: [grid.header, ...grid.rows],
  }));
  const created = await google.sheets.createSpreadsheet({
    title: buildSpreadsheetTitle(trip),
    tabs,
  });
  if (!created.ok) {
    return fail(toSyncFailure(created.error));
  }
  const marked = await google.drive.markAsTrip(created.value.spreadsheetId);
  return marked.ok ? created : fail(toSyncFailure(marked.error));
}

/** Sheets leaves out trailing empty cells; pad rows back to the header's width. */
function toGrid(tab: SheetTab, sectionName: SectionGrid['sectionName']): SectionGrid {
  const [header = [], ...rows] = tab.rows;
  return {
    sectionName,
    header,
    rows: rows.map((row) =>
      row.length >= header.length
        ? row
        : [...row, ...Array<string>(header.length - row.length).fill('')],
    ),
  };
}

/** Reads the ten tabs and writes them as a v3 prompt output, ready to be validated. */
export async function readSpreadsheetAsText(
  google: GoogleGateways,
  spreadsheetId: string,
): Promise<Result<string, TripSyncFailure>> {
  const tabs = await google.sheets.readTabs({ spreadsheetId, tabTitles: SECTION_NAMES });
  if (!tabs.ok) {
    return fail(toSyncFailure(tabs.error));
  }
  const grids = SECTION_NAMES.flatMap((sectionName, index) => {
    const tab = tabs.value[index];
    return tab === undefined ? [] : [toGrid(tab, sectionName)];
  });
  return succeed(serializeGridsAsImportText(grids));
}

function findStopRowIndex(itineraryRows: readonly (readonly string[])[], stopId: string) {
  const [header = [], ...rows] = itineraryRows;
  const dayIndex = header.indexOf(DAY_COLUMN);
  const orderIndex = header.indexOf(ORDER_COLUMN);
  const rowIndex = rows.findIndex(
    (row) =>
      getStopId({ dayNumber: Number(row[dayIndex]), order: Number(row[orderIndex]) }) === stopId,
  );
  return {
    rowIndex: rowIndex === -1 ? -1 : rowIndex + 1,
    columnIndex: header.indexOf(MAIN_OPTION_COLUMN),
  };
}

/**
 * Writes each pending meal choice as the `ref_id` of its itinerary row. The
 * row is looked up by `dia`/`orden` in the Sheet as it is now, in case rows
 * were moved by hand. Choices whose stop no longer exists are dropped.
 */
export async function writeMealChoices(params: {
  readonly google: GoogleGateways;
  readonly spreadsheetId: string;
  readonly choices: Readonly<Record<string, string>>;
}): Promise<Result<void, TripSyncFailure>> {
  const { google, spreadsheetId, choices } = params;
  if (Object.keys(choices).length === 0) {
    return succeed(undefined);
  }
  const tabs = await google.sheets.readTabs({ spreadsheetId, tabTitles: [ITINERARY_TAB] });
  if (!tabs.ok) {
    return fail(toSyncFailure(tabs.error));
  }
  const itineraryRows = tabs.value[0]?.rows ?? [];
  for (const [stopId, restaurantId] of Object.entries(choices)) {
    const { rowIndex, columnIndex } = findStopRowIndex(itineraryRows, stopId);
    if (rowIndex === -1 || columnIndex === -1) {
      continue;
    }
    const updated = await google.sheets.updateCell({
      spreadsheetId,
      tabTitle: ITINERARY_TAB,
      rowIndex,
      columnIndex,
      value: restaurantId,
    });
    if (!updated.ok) {
      return fail(toSyncFailure(updated.error));
    }
  }
  return succeed(undefined);
}
