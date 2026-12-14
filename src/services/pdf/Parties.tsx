import { Text, View } from "@react-pdf/renderer"

import type { Customer } from "@/db/schema"
import { formatAddress } from "@/utils/format"

import { formatContact, type Address } from "./helpers"
import { styles } from "./styles"

// Cliente e, ao lado, o local da obra (só quando foi preenchido e é diferente do endereço do cliente)
export function Parties({ customer, site }: { customer: Customer; site: Address }) {
  const contact = formatContact(customer)
  const address = formatAddress(customer)
  const siteAddress = formatAddress(site)

  return (
    <View style={styles.parties}>
      <View style={styles.party}>
        <Text style={styles.sectionTitle}>Cliente</Text>
        <Text style={styles.customerName}>{customer.name}</Text>
        {contact && <Text style={styles.muted}>{contact}</Text>}
        {address && <Text style={styles.muted}>{address}</Text>}
      </View>
      {siteAddress && siteAddress !== address && (
        <View style={styles.party}>
          <Text style={styles.sectionTitle}>Local da obra</Text>
          <Text style={styles.muted}>{siteAddress}</Text>
        </View>
      )}
    </View>
  )
}
