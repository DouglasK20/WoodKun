// "Quarto" → "Quarto (cópia)"; se já existir no projeto, "Quarto (cópia 2)", "(cópia 3)"…
// Duplicar uma cópia não empilha sufixos: "Quarto (cópia)" também vira "Quarto (cópia 2)"
const COPY_SUFFIX = / \(cópia(?: \d+)?\)$/

export function copyTitle(title: string, takenTitles: Set<string>) {
  const base = title.replace(COPY_SUFFIX, "")
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? " (cópia)" : ` (cópia ${n})`
    // O título tem no máximo 255 caracteres: corta a base para o sufixo caber
    const candidate = base.slice(0, 255 - suffix.length) + suffix
    if (!takenTitles.has(candidate)) return candidate
  }
}
