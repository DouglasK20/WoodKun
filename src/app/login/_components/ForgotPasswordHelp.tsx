import { KeyRound, Mail, Phone } from "lucide-react"

// Contato da marcenaria (das configurações da empresa), mostrado em "Esqueceu a senha?"
export type SupportContact = {
  companyName: string | null
  phone: string | null
  email: string | null
}

// Sem envio de e-mail configurado, quem redefine a senha é o administrador (tela Usuários)
export function ForgotPasswordHelp({ support }: { support: SupportContact }) {
  const hasContact = support.phone || support.email

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/60 p-4 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <KeyRound className="size-4 text-primary" />
        Recuperar acesso
      </p>
      <p className="text-muted-foreground">
        Peça ao administrador do sistema para redefinir a sua senha. Ele faz isso em <strong>Usuários</strong>, e você
        entra com a senha nova na hora.
      </p>
      {hasContact && (
        <div className="space-y-1.5 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">Fale com {support.companyName ?? "a empresa"}:</p>
          {support.phone && (
            <a href={`tel:${support.phone.replace(/\D/g, "")}`} className="flex items-center gap-2 text-foreground hover:text-primary">
              <Phone className="size-4" />
              {support.phone}
            </a>
          )}
          {support.email && (
            <a href={`mailto:${support.email}?subject=${encodeURIComponent("Recuperar acesso ao WoodKun")}`} className="flex items-center gap-2 text-foreground hover:text-primary">
              <Mail className="size-4" />
              {support.email}
            </a>
          )}
        </div>
      )}
    </div>
  )
}
