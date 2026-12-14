import { Text, View } from "@react-pdf/renderer"

import type { Terms } from "./helpers"
import { styles } from "./styles"

export function TermsBlock({ terms, title = "Condições", style = styles.notes }: { terms: Terms; title?: string; style?: typeof styles.notes }) {
  if (!terms.paymentTerms && !terms.deliveryTerms) return null
  return (
    <View style={style} wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {terms.paymentTerms && (
        <Text style={styles.term}>
          <Text style={styles.bold}>Pagamento: </Text>
          {terms.paymentTerms}
        </Text>
      )}
      {terms.deliveryTerms && (
        <Text style={styles.term}>
          <Text style={styles.bold}>Prazo de entrega: </Text>
          {terms.deliveryTerms}
        </Text>
      )}
    </View>
  )
}
