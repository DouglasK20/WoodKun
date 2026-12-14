// Para valores que sempre deveriam existir (ex.: o registro que acabou de ser salvo, uma variável de ambiente).
// Em vez de `valor!`, que esconde o problema, lança um erro com uma mensagem clara se ele faltar
export function ensure<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) throw new Error(message)
  return value
}

// Variável de ambiente obrigatória (ex.: DATABASE_URL)
export function requireEnv(name: string) {
  return ensure(process.env[name] || undefined, `Variável de ambiente ${name} não definida (confira o .env)`)
}
