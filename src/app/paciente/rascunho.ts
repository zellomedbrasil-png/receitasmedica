/**
 * Andamento do pedido (renovação ou consulta nova), para a pessoa sair, pagar no
 * app do banco e voltar no mesmo ponto, mesmo que o celular feche a página.
 * Fica só neste aparelho, por até 24 horas; é apagado ao enviar o pedido ou sair da conta.
 */
import { useEffect } from "react";
import type { TipoPedido } from "../dados";

const PREFIXO = "receitas-rascunho:";
const VALIDADE_MS = 24 * 3600_000;
const chave = (tipo: TipoPedido, pacienteId: string) => `${PREFIXO}${tipo}:${pacienteId}`;

export const lerRascunho = <T extends object>(tipo: TipoPedido, pacienteId: string): Partial<T> => {
  try {
    const cru = localStorage.getItem(chave(tipo, pacienteId));
    if (!cru) return {};
    const { em, dados } = JSON.parse(cru) as { em: number; dados: Partial<T> };
    if (dados && Date.now() - em < VALIDADE_MS) return dados;
    localStorage.removeItem(chave(tipo, pacienteId));
  } catch {
    /* sem armazenamento: segue sem rascunho */
  }
  return {};
};

export const limparRascunho = (tipo: TipoPedido, pacienteId: string) => {
  try {
    localStorage.removeItem(chave(tipo, pacienteId));
  } catch {
    /* sem armazenamento */
  }
};

/** Ao sair da conta: não deixa resposta de saúde guardada no aparelho. */
export const limparRascunhos = () => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIXO))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* sem armazenamento */
  }
};

/** Guarda a cada mudança enquanto `ativo`. */
export const useGuardarRascunho = (tipo: TipoPedido, pacienteId: string, dados: object, ativo: boolean) => {
  const texto = JSON.stringify(dados);
  useEffect(() => {
    if (!ativo) return;
    try {
      localStorage.setItem(chave(tipo, pacienteId), JSON.stringify({ em: Date.now(), dados: JSON.parse(texto) }));
    } catch {
      /* sem armazenamento */
    }
  }, [tipo, pacienteId, texto, ativo]);
};
