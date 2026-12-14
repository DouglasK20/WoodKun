import { Text, View } from "@react-pdf/renderer"

import { styles } from "./styles"

type NotesBlockProps = { notes: string | null; title?: string; style?: typeof styles.notes }

export function NotesBlock({ notes, title = "Observações", style = styles.notes }: NotesBlockProps) {
  if (!notes) return null
  return (
    <View style={style} wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text>{notes}</Text>
    </View>
  )
}
