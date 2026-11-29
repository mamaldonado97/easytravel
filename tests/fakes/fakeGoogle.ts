import type {
  CellUpdate,
  DriveGateway,
  FilePermission,
  FilePermissionRole,
  PickFailure,
  SpreadsheetPicker,
  GoogleAuthSession,
  GoogleApiFailure,
  SheetTab,
  SpreadsheetGateway,
  TripFile,
} from '../../src/infrastructure/google';
import type { GoogleGateways } from '../../src/infrastructure/storage';
import { fail, succeed, type Result } from '../../src/shared/lib';

interface FakeSpreadsheet {
  title: string;
  tabs: Map<string, string[][]>;
  isTrip: boolean;
  permissions: FilePermission[];
}

/**
 * Google Sheets and Drive kept in memory, with the same behaviour the app
 * relies on (Sheets drops trailing empty cells). Lets tests edit a "Sheet by
 * hand" and see what the app does.
 */
export class FakeGoogle implements SpreadsheetGateway, DriveGateway {
  readonly spreadsheets = new Map<string, FakeSpreadsheet>();
  failure: GoogleApiFailure | undefined;
  private nextId = 1;

  get gateways(): GoogleGateways {
    return { sheets: this, drive: this };
  }

  private check<Value>(produce: () => Value): Result<Value, GoogleApiFailure> {
    return this.failure === undefined ? succeed(produce()) : fail(this.failure);
  }

  createSpreadsheet({ title, tabs }: { title: string; tabs: readonly SheetTab[] }) {
    return Promise.resolve(
      this.check(() => {
        const spreadsheetId = `sheet-${String(this.nextId++)}`;
        this.spreadsheets.set(spreadsheetId, {
          title,
          isTrip: false,
          permissions: [{ emailAddress: 'yo@example.com', displayName: 'Yo', role: 'owner' }],
          tabs: new Map(tabs.map((tab) => [tab.title, tab.rows.map((row) => [...row])])),
        });
        return {
          spreadsheetId,
          spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
        };
      }),
    );
  }

  readTabs({ spreadsheetId, tabTitles }: { spreadsheetId: string; tabTitles: readonly string[] }) {
    const spreadsheet = this.spreadsheets.get(spreadsheetId);
    if (spreadsheet === undefined) {
      return Promise.resolve(fail<GoogleApiFailure>('notFound'));
    }
    return Promise.resolve(
      this.check(() =>
        tabTitles.map((title) => ({
          title,
          rows: (spreadsheet.tabs.get(title) ?? []).map((row) => {
            const lastFilled = row.findLastIndex((cell) => cell !== '');
            return row.slice(0, lastFilled + 1);
          }),
        })),
      ),
    );
  }

  updateCell({ spreadsheetId, tabTitle, rowIndex, columnIndex, value }: CellUpdate) {
    return Promise.resolve(
      this.check(() => {
        this.setCell({ spreadsheetId, tabTitle, rowIndex, columnIndex, value });
      }),
    );
  }

  markAsTrip(fileId: string) {
    return Promise.resolve(
      this.check(() => {
        const spreadsheet = this.spreadsheets.get(fileId);
        if (spreadsheet !== undefined) {
          spreadsheet.isTrip = true;
        }
      }),
    );
  }

  listTripFiles() {
    return Promise.resolve(
      this.check((): TripFile[] =>
        [...this.spreadsheets.entries()]
          .filter(([, spreadsheet]) => spreadsheet.isTrip)
          .map(([fileId, spreadsheet]) => ({
            fileId,
            name: spreadsheet.title,
            modifiedTime: '2026-11-29T10:00:00Z',
            webViewLink: undefined,
            isShared: spreadsheet.permissions.length > 1,
          })),
      ),
    );
  }

  isFileShared(fileId: string) {
    return Promise.resolve(
      this.check(() => (this.spreadsheets.get(fileId)?.permissions.length ?? 0) > 1),
    );
  }

  shareFile({
    fileId,
    emailAddress,
    role,
  }: {
    fileId: string;
    emailAddress: string;
    role: FilePermissionRole;
  }) {
    if (!emailAddress.endsWith('.com')) {
      return Promise.resolve(fail<GoogleApiFailure>('badRequest'));
    }
    return Promise.resolve(
      this.check(() => {
        this.spreadsheets
          .get(fileId)
          ?.permissions.push({ emailAddress, displayName: undefined, role });
      }),
    );
  }

  listPermissions(fileId: string) {
    return Promise.resolve(
      this.check(() => [...(this.spreadsheets.get(fileId)?.permissions ?? [])]),
    );
  }

  /** Edits a cell as someone would by hand in the Sheet. */
  setCell({ spreadsheetId, tabTitle, rowIndex, columnIndex, value }: CellUpdate): void {
    const row = this.spreadsheets.get(spreadsheetId)?.tabs.get(tabTitle)?.[rowIndex];
    if (row === undefined) {
      throw new Error(`No row ${String(rowIndex)} in ${tabTitle}`);
    }
    row[columnIndex] = value;
  }

  getCell(params: { spreadsheetId: string; tabTitle: string; rowIndex: number; column: string }) {
    const rows = this.spreadsheets.get(params.spreadsheetId)?.tabs.get(params.tabTitle) ?? [];
    const columnIndex = rows[0]?.indexOf(params.column) ?? -1;
    return rows[params.rowIndex]?.[columnIndex];
  }
}

/** A Google connection that the test switches on and off. */
export class FakeGoogleAuth implements GoogleAuthSession {
  private connected: boolean;
  private readonly listeners = new Set<() => void>();
  connectCalls = 0;
  shouldFailToConnect = false;

  constructor(isConnected = false) {
    this.connected = isConnected;
  }

  getAccessToken() {
    return Promise.resolve(this.connected ? 'fake-token' : undefined);
  }

  connect() {
    this.connectCalls += 1;
    if (this.shouldFailToConnect) {
      return Promise.resolve(fail<'cancelled'>('cancelled'));
    }
    this.setConnected(true);
    return Promise.resolve(succeed(undefined));
  }

  disconnect() {
    this.setConnected(false);
  }

  isConnected() {
    return this.connected;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setConnected(isConnected: boolean) {
    this.connected = isConnected;
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

/** Google Picker that "chooses" whatever the test says. */
export class FakePicker implements SpreadsheetPicker {
  nextPick: { readonly fileId: string } | { readonly failure: PickFailure } = {
    failure: 'cancelled',
  };
  pickCalls = 0;

  pickSpreadsheet() {
    this.pickCalls += 1;
    const pick = this.nextPick;
    return Promise.resolve('fileId' in pick ? succeed(pick.fileId) : fail(pick.failure));
  }
}
