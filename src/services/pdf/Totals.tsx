import { Text, View } from "@react-pdf/renderer"

import { formatCurrency } from "@/utils/format"

import type { QuoteDetail } from "../quoteService"
import { styles } from "./styles"

// Subtotal, desconto (se houver) e total de um orçamento
export function Totals({ quote, totalLabel = "Total" }: { quote: QuoteDetail; totalLabel?: string }) {
  return (
    <View style={styles.totals} wrap={false}>
      <View style={styles.totalRow}>
        <Text style={styles.muted}>Subtotal</Text>
        <Text>{formatCurrency(quote.subtotal)}</Text>
      </View>
      {quote.discount > 0 && (
        <View style={styles.totalRow}>
          <Text style={styles.muted}>Desconto</Text>
          <Text>- {formatCurrency(quote.discount)}</Text>
        </View>
      )}
      <View style={styles.grandTotal}>
        <Text style={styles.bold}>{totalLabel}</Text>
        <Text style={styles.grandTotalValue}>{formatCurrency(quote.total)}</Text>
      </View>
    </View>
  )
}
