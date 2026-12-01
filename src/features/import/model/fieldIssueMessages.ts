import { es } from '../../../shared/i18n';
import type { ValidationIssueCode } from './validationIssue';

/** Message of an issue raised by a single field: a CSV cell (v3) or a JSON value (v4). */
export function buildFieldMessage(code: ValidationIssueCode, field: string): string {
  const { messages } = es.importValidation;
  if (code === 'REQUIRED_FIELD_EMPTY') {
    return messages.requiredFieldEmpty(field);
  }
  return code === 'PLACEHOLDER_VALUE'
    ? messages.placeholderValue(field)
    : messages.invalidField(field);
}
