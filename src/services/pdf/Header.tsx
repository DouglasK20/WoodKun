import { Image, Text, View } from "@react-pdf/renderer"

import type { CompanySettings } from "@/db/schema"
import { formatAddress, formatDate } from "@/utils/format"

import { formatContact } from "./helpers"
import { logoSize, type Logo } from "./logo"
import { styles } from "./styles"

type HeaderProps = {
  company: CompanySettings | null
  logo: Logo
  // "Orçamento #12" / "Proposta #3"
  documentLabel: string
  issuedAt: string
  validUntil: string | null
}

// Logo e dados da marcenaria à esquerda; número, data de emissão e validade à direita
export function Header({ company, logo, documentLabel, issuedAt, validUntil }: HeaderProps) {
  return (
    <>
      <View style={styles.header}>
        <View style={styles.brand}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não é <img> e não aceita alt */}
          <Image src={logo.src} style={logoSize(logo.ratio)} />
          {company ? (
            <View style={styles.brandText}>
              <Text style={styles.brandName}>{company.name}</Text>
              {formatContact(company) && <Text style={styles.brandDetail}>{formatContact(company)}</Text>}
              {formatAddress(company) && <Text style={styles.brandDetail}>{formatAddress(company)}</Text>}
            </View>
          ) : (
            <Text style={styles.brandName}>WoodKun</Text>
          )}
        </View>
        <View style={styles.documentInfo}>
          <Text style={styles.documentNumber}>{documentLabel}</Text>
          <Text style={[styles.muted, styles.right]}>Emitido em {formatDate(issuedAt)}</Text>
          {validUntil && <Text style={[styles.muted, styles.right]}>Válido até {formatDate(validUntil)}</Text>}
        </View>
      </View>
      <View style={styles.divider} />
    </>
  )
}
