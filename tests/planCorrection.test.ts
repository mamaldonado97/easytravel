import { describe, expect, it } from 'vitest';
import {
  applyPlanCorrection,
  buildPlanCorrectionMessage,
  formatJsonPath,
  validatePlanValue,
} from '../src/features/import';
import { loadV4Plan, loadV4Request, type JsonObject } from './fixtures/v4Fixture';

function getFirstPlace(plan: JsonObject): JsonObject {
  return (plan.lugares as JsonObject[])[0] ?? {};
}

describe('v4 correction for the AI', () => {
  it('formats JSON paths the way the AI reads them', () => {
    expect(formatJsonPath(['dias', 1, 'paradas', 3, 'hora_inicio'])).toBe(
      'dias[1].paradas[3].hora_inicio',
    );
  });

  it('lists each error with its path and asks only for the affected keys', () => {
    const plan = loadV4Plan();
    getFirstPlace(plan).categoria = 'atracción';
    (plan.viaje as JsonObject).moneda = 'euros';
    const report = validatePlanValue({ request: loadV4Request(), plan });
    const message = buildPlanCorrectionMessage(report.issues);
    expect(message).toContain('2 errores');
    expect(message).toContain('[lugares[0].categoria]');
    expect(message).toContain('recibido: "atracción"');
    expect(message).toContain('"formato": "wayze-correccion-v4"');
    expect(message).toContain('las claves viaje, lugares');
  });

  it('asks to continue an answer that was cut, not to start again', () => {
    const message = buildPlanCorrectionMessage([
      { severity: 'error', code: 'JSON_TRUNCATED', message: 'Cortada.' },
    ]);
    expect(message).toContain('Continúa exactamente desde el último carácter');
  });

  it('asks for the whole answer again when the JSON itself is broken', () => {
    const message = buildPlanCorrectionMessage([
      { severity: 'error', code: 'JSON_SYNTAX_ERROR', message: 'JSON mal escrito.' },
    ]);
    expect(message).toContain('vuelve a enviar la respuesta completa');
  });
});

describe('applyPlanCorrection', () => {
  it('replaces only the keys the correction brings and keeps the rest of the draft', () => {
    const draft = loadV4Plan();
    getFirstPlace(draft).categoria = 'atracción';
    const correctedPlaces = loadV4Plan().lugares;
    const result = applyPlanCorrection(
      JSON.stringify(draft),
      `\`\`\`json\n${JSON.stringify({ formato: 'wayze-correccion-v4', lugares: correctedPlaces })}\n\`\`\``,
    );
    expect(result.ok && result.value.replacedKeys).toEqual(['lugares']);
    const merged = result.ok ? (JSON.parse(result.value.text) as JsonObject) : {};
    expect(merged.formato).toBe('wayze-plan-v4');
    expect(merged.dias).toEqual(draft.dias);
    expect(validatePlanValue({ request: loadV4Request(), plan: merged }).issues).toEqual([]);
  });

  it('fails when either text has no JSON', () => {
    expect(applyPlanCorrection('{}', 'nada').ok).toBe(false);
    expect(applyPlanCorrection('nada', '{"avisos": []}').ok).toBe(false);
  });
});
