import { createContext, use, type ReactNode } from 'react';
import type { SpreadsheetPicker } from '../../../infrastructure/google';

const SpreadsheetPickerContext = createContext<SpreadsheetPicker | undefined>(undefined);

interface SpreadsheetPickerProviderProps {
  /** `undefined` when the Picker is not configured (no API key or project number). */
  readonly picker: SpreadsheetPicker | undefined;
  readonly children: ReactNode;
}

export function SpreadsheetPickerProvider({ picker, children }: SpreadsheetPickerProviderProps) {
  return <SpreadsheetPickerContext value={picker}>{children}</SpreadsheetPickerContext>;
}

export function useSpreadsheetPicker(): SpreadsheetPicker | undefined {
  return use(SpreadsheetPickerContext);
}
