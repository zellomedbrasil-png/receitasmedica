/**
 * Como o paciente paga a consulta.
 *
 * Lançamento (Dr. Roberto, 22/12/2026): sem gateway. O paciente reserva o
 * horário, o app abre o WhatsApp da clínica com a mensagem pronta e a equipe
 * marca "pago" no painel (função `confirmar_pagamento` do banco).
 *
 * Para ligar o Asaas depois, sem mudar as telas:
 * 1. Criar `api/asaas-cobranca.js` (função da Vercel) que recebe o pedido,
 *    cria a cobrança no Asaas com ASAAS_API_KEY (variável só do servidor) e
 *    devolve o link de pagamento.
 * 2. Criar `api/asaas-webhook.js` que confere o token do webhook e, quando o
 *    Asaas avisar PAYMENT_RECEIVED, marca o pedido como pago no banco usando
 *    SUPABASE_SERVICE_ROLE_KEY (também só no servidor).
 * 3. Escrever `provedorAsaas` abaixo (cobrar = chamar /api/asaas-cobranca e
 *    devolver { tipo: "link", url }) e trocar PROVEDOR.
 * 4. A assinatura de R$ 29 usa o mesmo caminho com cobrança recorrente;
 *    depois é só ligar PLANO.disponivel em dados.ts.
 */
import { WHATSAPP_NUMBER } from "@/lib/receitas";
import { PLANO, TipoPedido, quandoLongo } from "./dados";

export type Cobranca = { tipo: "whatsapp" | "link"; url: string; rotulo: string };

export type ProvedorPagamento = {
  id: string;
  /** Pagamento confirmado automaticamente (gateway) ou pela equipe no painel. */
  confirmacao: "equipe" | "automatica";
  cobrar: (d: { pedidoId: string; nome: string; inicio: string; tipo?: TipoPedido }) => Promise<Cobranca>;
};

/** Número da clínica (o mesmo do site). */
export const linkWhatsappClinica = (texto: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;

export const provedorWhatsapp: ProvedorPagamento = {
  id: "whatsapp",
  confirmacao: "equipe",
  cobrar: async ({ pedidoId, nome, inicio, tipo }) => ({
    tipo: "whatsapp",
    rotulo: "Combinar o pagamento no WhatsApp",
    url: linkWhatsappClinica(
      `Olá! Sou ${nome} e reservei a teleconsulta (${tipo === "consulta" ? "consulta nova" : "renovação de receita"}) para ${quandoLongo(inicio)}. Quero combinar o pagamento de R$ ${PLANO.avulsa},00. (Pedido ${pedidoId.slice(0, 8)})`,
    ),
  }),
};

export const PROVEDOR: ProvedorPagamento = provedorWhatsapp;
