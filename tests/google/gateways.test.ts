import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createDriveGateway,
  createGoogleApiClient,
  createSheetsGateway,
  DRIVE_API_BASE_URL,
  SHEETS_API_BASE_URL,
  toColumnLetters,
} from '../../src/infrastructure/google';

interface RecordedRequest {
  readonly method: string;
  readonly url: URL;
  readonly authorization: string | null;
  readonly body: unknown;
}

const requests: RecordedRequest[] = [];
const server = setupServer();

async function record(request: Request): Promise<void> {
  const text = await request.text();
  requests.push({
    method: request.method,
    url: new URL(request.url),
    authorization: request.headers.get('Authorization'),
    body: text === '' ? undefined : (JSON.parse(text) as unknown),
  });
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  requests.length = 0;
});
afterAll(() => {
  server.close();
});

const client = createGoogleApiClient(() => Promise.resolve('test-token'));
const sheets = createSheetsGateway(client);
const drive = createDriveGateway(client);

describe('Sheets gateway', () => {
  it('creates the spreadsheet, formats every cell as text with a bold header, and writes RAW values', async () => {
    server.use(
      http.post(SHEETS_API_BASE_URL, async ({ request }) => {
        await record(request);
        return HttpResponse.json({
          spreadsheetId: 'abc',
          spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/abc/edit',
          sheets: [
            { properties: { sheetId: 11, title: 'meta' } },
            { properties: { sheetId: 12, title: 'viaje' } },
          ],
        });
      }),
      http.post(`${SHEETS_API_BASE_URL}/abc\\:batchUpdate`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({});
      }),
      http.post(`${SHEETS_API_BASE_URL}/abc/values\\:batchUpdate`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({});
      }),
    );
    const result = await sheets.createSpreadsheet({
      title: 'Viaje · Lisboa · 2026-12-11',
      tabs: [
        { title: 'meta', rows: [['schema_version'], ['3']] },
        { title: 'viaje', rows: [['destino'], ['Lisboa']] },
      ],
    });
    expect(result).toEqual({
      ok: true,
      value: {
        spreadsheetId: 'abc',
        spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/abc/edit',
      },
    });
    const [create, format, write] = requests;
    expect(create?.authorization).toBe('Bearer test-token');
    expect(create?.body).toEqual({
      properties: { title: 'Viaje · Lisboa · 2026-12-11' },
      sheets: [
        { properties: { title: 'meta', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'viaje', gridProperties: { frozenRowCount: 1 } } },
      ],
    });
    expect(JSON.stringify(format?.body)).toContain('"numberFormat":{"type":"TEXT"}');
    expect(JSON.stringify(format?.body)).toContain('"bold":true');
    expect(write?.body).toEqual({
      valueInputOption: 'RAW',
      data: [
        { range: "'meta'!A1", values: [['schema_version'], ['3']] },
        { range: "'viaje'!A1", values: [['destino'], ['Lisboa']] },
      ],
    });
  });

  it('stops at the first failing step', async () => {
    server.use(http.post(SHEETS_API_BASE_URL, () => new HttpResponse(null, { status: 403 })));
    expect(await sheets.createSpreadsheet({ title: 'x', tabs: [] })).toEqual({
      ok: false,
      error: 'forbidden',
    });
  });

  it('reads the tabs with one batchGet, as the user sees them', async () => {
    server.use(
      http.get(`${SHEETS_API_BASE_URL}/abc/values\\:batchGet`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({
          valueRanges: [
            { range: "'meta'!A1:E2", values: [['schema_version'], ['3']] },
            { range: "'avisos'!A1:Z1000" },
          ],
        });
      }),
    );
    const result = await sheets.readTabs({ spreadsheetId: 'abc', tabTitles: ['meta', 'avisos'] });
    expect(result).toEqual({
      ok: true,
      value: [
        { title: 'meta', rows: [['schema_version'], ['3']] },
        { title: 'avisos', rows: [] },
      ],
    });
    expect(requests[0]?.url.searchParams.getAll('ranges')).toEqual(["'meta'", "'avisos'"]);
    expect(requests[0]?.url.searchParams.get('valueRenderOption')).toBe('FORMATTED_VALUE');
  });

  it('rejects an answer with the wrong number of tabs', async () => {
    server.use(
      http.get(`${SHEETS_API_BASE_URL}/abc/values\\:batchGet`, () =>
        HttpResponse.json({ valueRanges: [] }),
      ),
    );
    expect(await sheets.readTabs({ spreadsheetId: 'abc', tabTitles: ['meta'] })).toEqual({
      ok: false,
      error: 'invalidResponse',
    });
  });

  it('updates one cell in RAW mode', async () => {
    server.use(
      http.put(`${SHEETS_API_BASE_URL}/abc/values/:range`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({});
      }),
    );
    const result = await sheets.updateCell({
      spreadsheetId: 'abc',
      tabTitle: 'itinerario',
      rowIndex: 14,
      columnIndex: 7,
      value: 'R08',
    });
    expect(result).toEqual({ ok: true, value: undefined });
    expect(requests[0]?.url.searchParams.get('valueInputOption')).toBe('RAW');
    expect(requests[0]?.body).toEqual({ range: "'itinerario'!H15", values: [['R08']] });
  });

  it('turns column indexes into A1 letters', () => {
    expect(toColumnLetters(0)).toBe('A');
    expect(toColumnLetters(7)).toBe('H');
    expect(toColumnLetters(25)).toBe('Z');
    expect(toColumnLetters(26)).toBe('AA');
    expect(toColumnLetters(27)).toBe('AB');
  });
});

describe('Drive gateway', () => {
  it('marks a file with the trip appProperties', async () => {
    server.use(
      http.patch(`${DRIVE_API_BASE_URL}/abc`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({ id: 'abc' });
      }),
    );
    expect(await drive.markAsTrip('abc')).toEqual({ ok: true, value: undefined });
    expect(requests[0]?.body).toEqual({ appProperties: { app: 'viajes', schemaVersion: '3' } });
  });

  it('lists only the trip files, newest first', async () => {
    server.use(
      http.get(DRIVE_API_BASE_URL, async ({ request }) => {
        await record(request);
        return HttpResponse.json({
          files: [{ id: 'abc', name: 'Viaje · Lisboa', modifiedTime: '2026-11-29T10:00:00Z' }],
        });
      }),
    );
    expect(await drive.listTripFiles()).toEqual({
      ok: true,
      value: [
        {
          fileId: 'abc',
          name: 'Viaje · Lisboa',
          modifiedTime: '2026-11-29T10:00:00Z',
          webViewLink: undefined,
          isShared: false,
        },
      ],
    });
    const query = requests[0]?.url.searchParams.get('q');
    expect(query).toContain("appProperties has { key='app' and value='viajes' }");
    expect(query).toContain("appProperties has { key='schemaVersion' and value='3' }");
    expect(query).toContain('trashed = false');
  });
});

describe('Google API client', () => {
  const schema = z.object({ value: z.number() });
  const url = 'https://www.googleapis.com/test';

  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [500, 'serverError'],
  ])('maps HTTP %i to %s', async (status, failure) => {
    server.use(http.get(url, () => new HttpResponse(null, { status })));
    expect(await client.send({ method: 'GET', url, responseSchema: schema })).toEqual({
      ok: false,
      error: failure,
    });
  });

  it('rejects answers that do not match the schema or are not JSON', async () => {
    server.use(http.get(url, () => HttpResponse.json({ value: 'not a number' })));
    expect(await client.send({ method: 'GET', url, responseSchema: schema })).toEqual({
      ok: false,
      error: 'invalidResponse',
    });
    server.use(http.get(url, () => new HttpResponse('<html>', { status: 200 })));
    expect(await client.send({ method: 'GET', url, responseSchema: schema })).toEqual({
      ok: false,
      error: 'invalidResponse',
    });
  });

  it('reports a network error as offline', async () => {
    server.use(http.get(url, () => HttpResponse.error()));
    expect(await client.send({ method: 'GET', url, responseSchema: schema })).toEqual({
      ok: false,
      error: 'offline',
    });
  });

  it('does not call Google without a token', async () => {
    const disconnected = createGoogleApiClient(() => Promise.resolve(undefined));
    expect(await disconnected.send({ method: 'GET', url, responseSchema: schema })).toEqual({
      ok: false,
      error: 'notConnected',
    });
    expect(requests).toEqual([]);
  });
});
