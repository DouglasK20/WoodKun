import { Text, View } from "@react-pdf/renderer"

import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import { formatCurrency } from "@/utils/format"

import type { QuoteDetail } from "../quoteService"
import { styles } from "./styles"

const quantityFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

export function ItemsTable({ items }: { items: QuoteDetail["items"] }) {
  return (
    <>
      {/* minPresenceAhead: o cabeçalho não fica sozinho no pé da página, longe da primeira linha */}
      <View style={styles.tableHeader} wrap={false} minPresenceAhead={40}>
        <Text style={styles.colDescription}>Descrição</Text>
        <Text style={styles.colQuantity}>Qtd.</Text>
        <Text style={styles.colUnit}>Un.</Text>
        <Text style={styles.colPrice}>Valor unit.</Text>
        <Text style={styles.colSubtotal}>Subtotal</Text>
      </View>
      {items.map((item, index) => (
        // wrap={false}: uma linha da tabela nunca é cortada entre duas páginas
        <View key={index} style={styles.tableRow} wrap={false}>
          <View style={styles.colDescription}>
            <Text>{item.description}</Text>
            <Text style={styles.itemType}>{item.type === "PRODUCT" ? "Produto" : "Material"}</Text>
          </View>
          <Text style={styles.colQuantity}>{quantityFormat.format(item.quantity)}</Text>
          <Text style={styles.colUnit}>{MEASUREMENT_UNIT_SHORT[item.measurementUnit]}</Text>
          <Text style={styles.colPrice}>{formatCurrency(item.unitPrice)}</Text>
          <Text style={styles.colSubtotal}>{formatCurrency(item.quantity * item.unitPrice)}</Text>
        </View>
      ))}
    </>
  )
}
