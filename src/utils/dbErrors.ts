// O Drizzle embrulha o erro do MySQL num DrizzleQueryError; o código original fica em error.cause
export function isForeignKeyError(error: unknown) {
  if (typeof error !== "object" || error === null || !("cause" in error)) return false
  const { cause } = error
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "ER_ROW_IS_REFERENCED_2"
}
