// Logo do cabeçalho dos PDFs: o da empresa (convertido e reduzido) ou o padrão do WoodKun
import path from "node:path"
import sharp from "sharp"

import { readImageByUrl } from "../uploadService"

// Logo padrão (WoodKun), usado enquanto a empresa não envia o dela
const DEFAULT_LOGO_PATH = path.join(process.cwd(), "public/assets/Logotipo-WoodKun-pdf.png")
const DEFAULT_LOGO_RATIO = 240 / 187

// Área máxima do logo no cabeçalho (em pontos)
const LOGO_MAX_WIDTH = 90
const LOGO_MAX_HEIGHT = 56

export type Logo = {
  src: string | { data: Buffer; format: "png" }
  // largura ÷ altura da imagem, para calcular o tamanho sem esticar
  ratio: number
}

// Encaixa o logo na área máxima mantendo a proporção (largo: limita a largura; quadrado/alto: limita a altura)
export function logoSize(ratio: number) {
  return ratio >= LOGO_MAX_WIDTH / LOGO_MAX_HEIGHT
    ? { width: LOGO_MAX_WIDTH, height: LOGO_MAX_WIDTH / ratio }
    : { width: LOGO_MAX_HEIGHT * ratio, height: LOGO_MAX_HEIGHT }
}

// Logo da empresa convertido para PNG e reduzido: o react-pdf não lê WebP, e um logo de 5 MB deixaria o PDF enorme
export async function loadLogo(logoUrl: string | null | undefined): Promise<Logo> {
  const defaultLogo = { src: DEFAULT_LOGO_PATH, ratio: DEFAULT_LOGO_RATIO }
  const image = await readImageByUrl(logoUrl)
  if (!image) return defaultLogo

  try {
    // resolveWithObject: além dos bytes, devolve largura/altura finais (usadas para calcular a proporção)
    const { data, info } = await sharp(image.bytes)
      .resize({ width: 400, height: 400, fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true })
    return { src: { data, format: "png" }, ratio: info.width / info.height }
  } catch {
    // Arquivo corrompido: melhor gerar o PDF com o logo padrão do que falhar
    return defaultLogo
  }
}
