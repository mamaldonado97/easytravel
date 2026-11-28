/**
 * Marks a branch the type system proves unreachable, so adding a new union
 * member turns every non-exhaustive switch into a compile error.
 */
export function assertNever(unexpectedValue: never): never {
  throw new Error(`Unexpected value: ${String(unexpectedValue)}`);
}
