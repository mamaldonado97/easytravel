import { z } from 'zod';
import { fail, succeed, type Result } from '../../shared/lib';
import type { GoogleApiClient, GoogleApiFailure } from './googleApiClient';

export const SHEETS_API_BASE_URL = 'https://sheets.googleapis.com/v4/spreadsheets';

/** One tab of a spreadsheet as a grid of strings; the first row is the header. */
export interface SheetTab {
  readonly title: string;
  readonly rows: readonly (readonly string[])[];
}

export interface CreatedSpreadsheet {
  readonly spreadsheetId: string;
  readonly spreadsheetUrl: string;
}

export interface CellUpdate {
  readonly spreadsheetId: string;
  readonly tabTitle: string;
  /** 0-based index in the tab, header included. */
  readonly rowIndex: number;
  readonly columnIndex: number;
  readonly value: string;
}

/** The Google Sheets operations the app needs. Tests replace it with a fake or MSW. */
export interface SpreadsheetGateway {
  createSpreadsheet(params: {
    readonly title: string;
    readonly tabs: readonly SheetTab[];
  }): Promise<Result<CreatedSpreadsheet, GoogleApiFailure>>;
  readTabs(params: {
    readonly spreadsheetId: string;
    readonly tabTitles: readonly string[];
  }): Promise<Result<SheetTab[], GoogleApiFailure>>;
  updateCell(update: CellUpdate): Promise<Result<void, GoogleApiFailure>>;
}

const createdSpreadsheetSchema = z.object({
  spreadsheetId: z.string(),
  spreadsheetUrl: z.string(),
  sheets: z.array(z.object({ properties: z.object({ sheetId: z.number(), title: z.string() }) })),
});

const batchGetSchema = z.object({
  valueRanges: z
    .array(
      z.object({
        range: z.string(),
        values: z.array(z.array(z.string())).optional(),
      }),
    )
    .default([]),
});

const anyResponseSchema = z.unknown();

const FIRST_LETTER_CODE = 'A'.charCodeAt(0);
const LETTERS_IN_ALPHABET = 26;

/** Column index (0 = A) to its A1 letters: 0 → A, 25 → Z, 26 → AA. */
export function toColumnLetters(columnIndex: number): string {
  let remaining = columnIndex + 1;
  let letters = '';
  while (remaining > 0) {
    const letterIndex = (remaining - 1) % LETTERS_IN_ALPHABET;
    letters = String.fromCharCode(FIRST_LETTER_CODE + letterIndex) + letters;
    remaining = Math.floor((remaining - 1) / LETTERS_IN_ALPHABET);
  }
  return letters;
}

function quoteTabTitle(title: string): string {
  return `'${title.replaceAll("'", "''")}'`;
}

/**
 * Every cell is formatted as plain text, so that when someone edits the Sheet
 * by hand Google does not turn "10:30" into a time or "3.1" into a number.
 */
function buildFormattingRequests(sheetIds: readonly number[]) {
  return sheetIds.flatMap((sheetId) => [
    {
      repeatCell: {
        range: { sheetId },
        cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } },
        fields: 'userEnteredFormat.numberFormat',
      },
    },
    {
      repeatCell: {
        range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
        cell: { userEnteredFormat: { textFormat: { bold: true } } },
        fields: 'userEnteredFormat.textFormat.bold',
      },
    },
  ]);
}

export function createSheetsGateway(client: GoogleApiClient): SpreadsheetGateway {
  return {
    createSpreadsheet: async ({ title, tabs }) => {
      const created = await client.send({
        method: 'POST',
        url: SHEETS_API_BASE_URL,
        body: {
          properties: { title },
          sheets: tabs.map((tab) => ({
            properties: { title: tab.title, gridProperties: { frozenRowCount: 1 } },
          })),
        },
        responseSchema: createdSpreadsheetSchema,
      });
      if (!created.ok) {
        return created;
      }
      const { spreadsheetId, spreadsheetUrl, sheets } = created.value;
      const formatted = await client.send({
        method: 'POST',
        url: `${SHEETS_API_BASE_URL}/${spreadsheetId}:batchUpdate`,
        body: {
          requests: buildFormattingRequests(sheets.map((sheet) => sheet.properties.sheetId)),
        },
        responseSchema: anyResponseSchema,
      });
      if (!formatted.ok) {
        return formatted;
      }
      // RAW keeps every value exactly as written: Google does not reinterpret dates or numbers.
      const written = await client.send({
        method: 'POST',
        url: `${SHEETS_API_BASE_URL}/${spreadsheetId}/values:batchUpdate`,
        body: {
          valueInputOption: 'RAW',
          data: tabs.map((tab) => ({ range: `${quoteTabTitle(tab.title)}!A1`, values: tab.rows })),
        },
        responseSchema: anyResponseSchema,
      });
      return written.ok ? succeed({ spreadsheetId, spreadsheetUrl }) : written;
    },

    readTabs: async ({ spreadsheetId, tabTitles }) => {
      const query = new URLSearchParams({ valueRenderOption: 'FORMATTED_VALUE' });
      for (const title of tabTitles) {
        query.append('ranges', quoteTabTitle(title));
      }
      const response = await client.send({
        method: 'GET',
        url: `${SHEETS_API_BASE_URL}/${spreadsheetId}/values:batchGet?${query.toString()}`,
        responseSchema: batchGetSchema,
      });
      if (!response.ok) {
        return response;
      }
      if (response.value.valueRanges.length !== tabTitles.length) {
        return fail('invalidResponse');
      }
      return succeed(
        tabTitles.map((title, index) => ({
          title,
          rows: response.value.valueRanges[index]?.values ?? [],
        })),
      );
    },

    updateCell: async ({ spreadsheetId, tabTitle, rowIndex, columnIndex, value }) => {
      const range = `${quoteTabTitle(tabTitle)}!${toColumnLetters(columnIndex)}${String(rowIndex + 1)}`;
      const query = new URLSearchParams({ valueInputOption: 'RAW' });
      const response = await client.send({
        method: 'PUT',
        url: `${SHEETS_API_BASE_URL}/${spreadsheetId}/values/${encodeURIComponent(range)}?${query.toString()}`,
        body: { range, values: [[value]] },
        responseSchema: anyResponseSchema,
      });
      return response.ok ? succeed(undefined) : response;
    },
  };
}
