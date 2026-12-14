// Degradê em tons de madeira: dois "brilhos" (radial) sobre uma base escura (linear)
export const WOOD_GRADIENT = [
  "radial-gradient(ellipse at 15% 10%, oklch(0.66 0.13 68 / 0.55), transparent 55%)",
  "radial-gradient(ellipse at 90% 85%, oklch(0.5 0.12 40 / 0.6), transparent 60%)",
  "linear-gradient(140deg, oklch(0.36 0.06 58), oklch(0.2 0.03 50))",
].join(", ")

// Linhas onduladas bem claras, imitando os veios da madeira
export function WoodGrain({ className }: { className?: string }) {
  const lines = Array.from({ length: 14 }, (_, index) => {
    const y = 40 + index * 60
    const wave = 18 + (index % 4) * 8
    return `M -50 ${y} C 150 ${y - wave}, 300 ${y + wave}, 450 ${y} S 750 ${y - wave}, 900 ${y}`
  })

  return (
    <svg className={className} viewBox="0 0 850 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {lines.map((d, index) => (
        <path key={index} d={d} fill="none" stroke="white" strokeOpacity={index % 3 === 0 ? 0.09 : 0.05} strokeWidth={index % 3 === 0 ? 2 : 1} />
      ))}
    </svg>
  )
}
