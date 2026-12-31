import { HeartHandshake, MessageCircle, Phone } from "lucide-react";
import { linkWhatsappClinica } from "../pagamentos";

/**
 * Caixa de apoio quando o paciente relata piora do humor ou pensamentos de se
 * machucar (regra do Dr. Roberto, 22/12/2026): mostra SAMU 192 e CVV 188, e a
 * equipe é avisada na hora por um alerta no painel.
 */
const ApoioRisco = ({ equipeAvisada }: { equipeAvisada: boolean }) => (
  <div className="space-y-3 rounded-[22px] border-2 border-rose-200 bg-rose-50 p-5 text-rose-950">
    <p className="flex items-center gap-2 font-bold">
      <HeartHandshake className="h-5 w-5" /> Obrigado por contar. Você não está sozinho(a).
    </p>
    <p className="text-[0.95em]">Antes de seguir com a renovação, queremos falar com você. Se estiver em perigo agora, ligue:</p>
    <div className="grid grid-cols-2 gap-2">
      <a href="tel:192" className="flex h-14 flex-col items-center justify-center rounded-2xl bg-rose-600 font-bold text-white">
        <span className="flex items-center gap-1">
          <Phone className="h-4 w-4" /> 192
        </span>
        <span className="text-xs font-medium">SAMU</span>
      </a>
      <a href="tel:188" className="flex h-14 flex-col items-center justify-center rounded-2xl bg-white font-bold text-rose-700 ring-1 ring-rose-200">
        <span className="flex items-center gap-1">
          <Phone className="h-4 w-4" /> 188
        </span>
        <span className="text-xs font-medium">CVV, 24 horas, ligação gratuita</span>
      </a>
    </div>
    <p className="text-sm">O CVV também atende por chat em cvv.org.br.</p>
    <p className="text-sm font-medium">{equipeAvisada ? "A equipe da clínica já foi avisada e vai falar com você pelo WhatsApp." : "Avisando a equipe da clínica..."}</p>
    <a
      href={linkWhatsappClinica("Olá, preciso de ajuda. Respondi na triagem do app que meu humor piorou ou que tive pensamentos de me machucar.")}
      target="_blank"
      rel="noreferrer"
      className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-bold text-white"
    >
      <MessageCircle className="h-5 w-5" /> Falar com a clínica agora
    </a>
  </div>
);

export default ApoioRisco;
