import { Text, View } from "@react-pdf/renderer"

import { styles } from "./styles"

// fixed: repete em todas as páginas
export function Footer({ label }: { label: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>{label}</Text>
      <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
    </View>
  )
}
