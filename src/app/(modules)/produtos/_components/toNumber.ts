// Campo numérico vazio vira NaN com valueAsNumber; nos cálculos da tela tratamos como 0
export function toNumber(value: number) {
  return Number.isFinite(value) ? value : 0
}
