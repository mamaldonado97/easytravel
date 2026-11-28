/** Outcome of an operation that can fail as part of its normal flow. */
export type Result<Value, Failure> =
  { readonly ok: true; readonly value: Value } | { readonly ok: false; readonly error: Failure };

/** Builds a successful {@link Result}. */
export function succeed<Value>(value: Value): Result<Value, never> {
  return { ok: true, value };
}

/** Builds a failed {@link Result}. */
export function fail<Failure>(error: Failure): Result<never, Failure> {
  return { ok: false, error };
}
