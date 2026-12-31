/**
 * Plantão (Dr. Roberto, 31/12/2026): depois das perguntas, o paciente paga,
 * anexa o comprovante e avisa a secretária pelo WhatsApp. O médico de plantão
 * inicia a consulta. Substitui a escolha de horário na renovação e na consulta nova.
 *
 * Telas: TelaPagamento → TelaComprovante → PlantaoEnviado.
 * O comprovante sobe pelo app (pasta privada do paciente): o link do WhatsApp
 * não leva anexo, só a mensagem pronta.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CheckCircle2, Copy, CreditCard, ExternalLink, FileText, Loader2, MessageCircle, Paperclip, QrCode, ShieldCheck, Star, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHECKOUT_CARTAO, PIX_COPIA_E_COLA } from "@/lib/pagamento";
import qrPix from "@/assets/pix-consulta-avulsa.svg";
import { PLANO, TIPOS_COMPROVANTE, TipoPedido, emAtendimento, proximoAtendimento, reais, validarComprovante } from "../dados";
import { linkWhatsappClinica } from "../pagamentos";
import { r } from "../base";
import { Cartao } from "../ui";
import { avisarErro, mascaraTelefone } from "../util";

export const TRUSTPILOT_URL = "https://br.trustpilot.com/review/receitas.site";

/**
 * Avaliações reais do Trustpilot, copiadas palavra por palavra (vistas em 31/12/2026).
 * Paciente identificado só pelas iniciais (Res. CFM 2.336/2023). Não inventar nem editar texto.
 */
const AVALIACOES = [{ iniciais: "L. L.", titulo: "Avaliação prévia", texto: "Avaliei o perfil do médico e com base em tratamento existente por segurança. Boa experiencia...gostei.", data: "29/12/2026" }];

const rotuloTipo = (tipo: TipoPedido) => (tipo === "consulta" ? "consulta nova" : "renovação de receita");

const msgAtendente = (nome: string, tipo: TipoPedido) =>
  linkWhatsappClinica(`Olá! Sou ${nome} e estou no app do receitas.site, na ${rotuloTipo(tipo)}. Tenho uma dúvida antes de pagar.`);

const msgSecretaria = (nome: string, tipo: TipoPedido) =>
  linkWhatsappClinica(
    `Olá! Sou ${nome}. Paguei a consulta de ${reais(PLANO.avulsa)} e enviei o comprovante pelo app. Quero iniciar a ${rotuloTipo(tipo)} com o médico de plantão.`,
  );

/**
 * Selo do médico: "Online" verde piscando no horário de atendimento (pedido do Dr. Roberto, 31/12/2026).
 * Fora dele, cinza: "Atendimento a partir das 10h" com o dia (provisório, aguardando o texto dele).
 */
export const MedicoPlantao = () => {
  const [online, setOnline] = useState(emAtendimento());
  useEffect(() => {
    const t = setInterval(() => setOnline(emAtendimento()), 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center gap-3 rounded-[22px] border border-white/10 bg-gradient-to-br from-[#10251d] to-[#14171c] px-4 py-3">
      <div className="relative shrink-0">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-emerald-500 text-base font-extrabold text-[#0F1115]">RA</div>
        <span className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-[#16191f] ${online ? "bg-[#22c55e]" : "bg-slate-400"}`}>
          {online && <span className="absolute inset-0 animate-ping rounded-full bg-[#22c55e] opacity-60" />}
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-bold text-white">
          Dr. Roberto Arcanjo{" "}
          {online && <span className="animate-pulse text-sm font-bold text-[#4ade80]">(Online)</span>}
        </p>
        <p className="text-sm text-white/70">Médico de plantão · <span className="whitespace-nowrap">CRM-CE 26.155</span></p>
        {!online && (
          <p className="mt-1 text-sm font-semibold text-white/80">
            Atendimento a partir das 10h{proximoAtendimento() === "hoje" ? "" : ` de ${proximoAtendimento()}`}
          </p>
        )}
      </div>
    </div>
  );
};

const Estrelas = ({ tamanho = "h-4 w-4" }: { tamanho?: string }) => (
  <span className="flex gap-0.5" aria-label="5 de 5 estrelas">
    {Array.from({ length: 5 }).map((_, i) => (
      <span key={i} className="grid place-items-center bg-[#00b67a] p-0.5">
        <Star className={`${tamanho} fill-white text-white`} />
      </span>
    ))}
  </span>
);

/** Prova social: avaliações reais, com link para a página no Trustpilot. */
export const AvaliacoesTrustpilot = () => (
  <Cartao>
    <div className="flex items-center justify-between gap-3">
      <p className="flex items-center gap-1.5 font-bold text-slate-900">
        <Star className="h-5 w-5 fill-[#00b67a] text-[#00b67a]" /> Trustpilot
      </p>
      <a href={TRUSTPILOT_URL} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-semibold text-emerald-700">
        Ver avaliações <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
    {AVALIACOES.map((a) => (
      <figure key={a.iniciais} className="mt-3 rounded-2xl bg-slate-50 p-4">
        <Estrelas />
        <p className="mt-2 font-semibold text-slate-900">{a.titulo}</p>
        <blockquote className="mt-1 text-[0.95em] leading-relaxed text-slate-700">“{a.texto}”</blockquote>
        <figcaption className="mt-2 text-xs text-slate-500">
          {a.iniciais} · {a.data} · avaliação não solicitada
        </figcaption>
      </figure>
    ))}
  </Cartao>
);

const Atendente = ({ nome, tipo }: { nome: string; tipo: TipoPedido }) => (
  <a
    href={msgAtendente(nome, tipo)}
    target="_blank"
    rel="noreferrer"
    className="flex h-11 w-full items-center justify-center gap-2 text-[0.95em] font-semibold text-slate-700"
  >
    <MessageCircle className="h-5 w-5 text-[#25D366]" /> Dúvidas? Falar com a atendente
  </a>
);

/** Tela 1: pagamento. Só avança por "Já paguei: anexar comprovante". */
export const TelaPagamento = ({ nome, tipo, resumo, onPago }: { nome: string; tipo: TipoPedido; resumo: string; onPago: () => void }) => {
  const [aba, setAba] = useState<"pix" | "cartao">("pix");
  // Depois de copiar o Pix ou abrir o cartão, o destaque passa para "Já paguei".
  const [pagando, setPagando] = useState(false);
  const [mostrarCodigo, setMostrarCodigo] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(PIX_COPIA_E_COLA);
      toast.success("Código Pix copiado! Agora abra o app do seu banco.");
    } catch {
      setMostrarCodigo(true);
      toast.error("Não foi possível copiar sozinho. Segure o dedo no código que apareceu e toque em copiar.");
    }
    setPagando(true);
  };
  return (
    <div className="space-y-3">
      <MedicoPlantao />

      <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
        <div className="p-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="font-semibold text-slate-900">{tipo === "consulta" ? "Consulta nova" : "Consulta de renovação"}</p>
            <p className="shrink-0 text-[1.75em] font-extrabold leading-none tracking-tight text-slate-900">{reais(PLANO.avulsa)}</p>
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">{resumo}</p>
        </div>
        <div className="mx-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1" role="tablist">
          {(
            [
              ["pix", "Pix", QrCode],
              ["cartao", "Cartão", CreditCard],
            ] as const
          ).map(([id, rot, Icone]) => (
            <button
              key={id}
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${aba === id ? "bg-white/10 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "text-slate-500"}`}
            >
              <Icone className="h-4 w-4" /> {rot}
            </button>
          ))}
        </div>
        <div className="p-4">
          {aba === "pix" ? (
            <div>
              <Button variant={pagando ? "outline" : "default"} className="h-[50px] w-full rounded-full text-base" onClick={() => void copiar()}>
                {pagando && !mostrarCodigo ? <CheckCircle2 className="h-5 w-5" /> : <Copy className="h-5 w-5" />} {pagando && !mostrarCodigo ? "Código copiado" : "Copiar código Pix"}
              </Button>
              {mostrarCodigo && <p className="mt-3 select-all break-all rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{PIX_COPIA_E_COLA}</p>}
              <ol className="mt-4 space-y-2 text-[0.95em] text-slate-700">
                {["Toque em copiar código Pix.", "Abra o app do seu banco e escolha Pix copia e cola.", "Pague, volte aqui e anexe o comprovante."].map((t, i) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
              <details className="mt-3">
                <summary className="flex min-h-11 cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-slate-500">
                  <QrCode className="h-4 w-4" /> Está no computador? Ver o QR Code
                </summary>
                <div className="mx-auto mt-2 w-fit rounded-2xl bg-[#ffffff] p-3">
                  <img src={qrPix} alt="QR Code Pix da consulta de R$ 39" className="h-44 w-44" />
                </div>
              </details>
            </div>
          ) : (
            <div>
              <p className="text-sm text-slate-500">Pague com cartão de crédito na página segura da InfinitePay. Depois, tire um print da tela de pagamento aprovado, volte aqui e anexe.</p>
              <Button asChild variant={pagando ? "outline" : "default"} className="mt-3 h-[50px] w-full rounded-full text-base">
                <a href={CHECKOUT_CARTAO} target="_blank" rel="noreferrer" onClick={() => setPagando(true)}>
                  <CreditCard className="h-4 w-4" /> Pagar com cartão
                </a>
              </Button>
            </div>
          )}
        </div>
        <p className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs leading-relaxed text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          Depois do comprovante, o médico de plantão chama você no WhatsApp para iniciar a consulta.{" "}
          {tipo === "consulta"
            ? "O médico decide o tratamento durante a consulta. A consulta não garante receita."
            : "A receita depende da avaliação do médico. Se ele não puder renovar, devolvemos 100% do valor."}
        </p>
      </div>

      {/* Só acompanha a tela depois que a pessoa começou a pagar, para não cobrir o Pix. */}
      <div className={pagando ? "sticky bottom-[calc(62px+env(safe-area-inset-bottom))] z-10 space-y-1 bg-[#0F1115] pb-1 pt-2 shadow-[0_-18px_18px_#0F1115]" : "space-y-1"}>
        <Button variant={pagando ? "default" : "outline"} className="h-auto min-h-[50px] w-full whitespace-normal rounded-[25px] px-3 text-[0.92em] font-semibold" onClick={onPago}>
          <Paperclip className="h-5 w-5" /> Já paguei: anexar comprovante
        </Button>
        <Atendente nome={nome} tipo={tipo} />
      </div>

      <AvaliacoesTrustpilot />
    </div>
  );
};

/** Tela 2: anexar o comprovante. O botão só libera com arquivo; ao enviar, abre o WhatsApp da secretária. */
export const TelaComprovante = ({
  nome,
  tipo,
  enviar,
  onEnviado,
}: {
  nome: string;
  tipo: TipoPedido;
  enviar: (arquivo: File) => Promise<string>;
  onEnviado: (consultaId: string, whatsapp: string) => void;
}) => {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!arquivo || !arquivo.type.startsWith("image/")) return setPrevia(null);
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  const escolher = (f: File | undefined) => {
    if (!f) return;
    try {
      validarComprovante(f);
      setArquivo(f);
    } catch (err) {
      avisarErro(err);
    }
  };

  const confirmar = async () => {
    if (!arquivo) return;
    const url = msgSecretaria(nome, tipo);
    // A janela abre no clique (senão o navegador bloqueia) e recebe o endereço depois do envio.
    const janela = window.open("", "_blank");
    if (janela) janela.opener = null;
    setOcupado(true);
    try {
      const consultaId = await enviar(arquivo);
      if (janela) janela.location.href = url;
      onEnviado(consultaId, url);
    } catch (err) {
      janela?.close();
      avisarErro(err);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={entrada}
        type="file"
        accept={TIPOS_COMPROVANTE.join(",")}
        className="hidden"
        aria-label="Comprovante de pagamento"
        onChange={(ev) => {
          escolher(ev.target.files?.[0]);
          ev.target.value = "";
        }}
      />
      {!arquivo ? (
        <button
          onClick={() => entrada.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-[22px] border border-dashed border-emerald-500/50 bg-white px-5 py-6 text-center"
        >
          <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-700">
            <Upload className="h-7 w-7" />
          </span>
          <span className="text-lg font-bold text-slate-900">Anexar comprovante</span>
          <span className="text-sm text-slate-500">Foto ou print da tela do banco, ou o PDF</span>
        </button>
      ) : (
        <Cartao>
          <div className="flex items-center gap-3">
            {previa ? (
              <img src={previa} alt="Prévia do comprovante" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="grid h-20 w-16 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
                <FileText className="h-7 w-7" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Comprovante anexado
              </p>
              <p className="truncate text-sm text-slate-500">{arquivo.name}</p>
            </div>
            <button onClick={() => entrada.current?.click()} className="shrink-0 text-sm font-semibold text-slate-500 underline">
              Trocar
            </button>
          </div>
        </Cartao>
      )}

      <p className="px-1 text-sm leading-relaxed text-slate-500">
        Ao enviar, você entra na fila do médico de plantão. O comprovante fica guardado com segurança no app e abrimos o WhatsApp da secretária com a mensagem pronta: é só tocar em enviar lá.
      </p>

      {/* Fica no lugar, sem acompanhar a tela: em celular pequeno cobria a área de anexar. */}
      <div className="space-y-1 pt-1">
        <Button className="h-auto min-h-[50px] w-full whitespace-normal rounded-[25px] py-3 text-base font-semibold" disabled={!arquivo || ocupado} onClick={() => void confirmar()}>
          {ocupado ? <Loader2 className="h-5 w-5 animate-spin" /> : <MessageCircle className="h-5 w-5" />}
          {arquivo ? "Enviar comprovante e avisar a secretária" : "Anexe o comprovante para continuar"}
        </Button>
        <Atendente nome={nome} tipo={tipo} />
      </div>
      <MedicoPlantao />
    </div>
  );
};

/** Tela final: comprovante recebido. */
export const PlantaoEnviado = ({ consultaId, whatsapp, telefone }: { consultaId: string; whatsapp: string; telefone: string }) => (
  <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
    <Cartao className="mt-4 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}>
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
      </motion.div>
      <h1 className="mt-3 text-[1.4em] font-bold text-slate-900">Pronto! Você está na fila</h1>
      <p className="mt-3 text-[0.95em] leading-relaxed text-slate-600">
        Recebemos o seu comprovante. A secretária confere o pagamento e o médico de plantão entra em contato pelo WhatsApp do seu cadastro:
      </p>
      <p className="mt-2 text-lg font-bold text-emerald-700">{mascaraTelefone(telefone)}</p>
      <p className="mt-2 text-sm text-slate-500">Deixe o celular por perto. Se o número estiver errado, avise a secretária.</p>
    </Cartao>
    <MedicoPlantao />
    <Button asChild className="h-auto min-h-[50px] w-full whitespace-normal rounded-[25px] bg-[#25D366] text-center text-base font-semibold text-[#0F1115] hover:bg-[#1ebe5b]">
      <a href={whatsapp} target="_blank" rel="noreferrer">
        <MessageCircle className="h-5 w-5" /> Abrir o WhatsApp da secretária
      </a>
    </Button>
    <Button asChild variant="outline" className="h-[46px] w-full rounded-full">
      <Link to={r(`/consultas/${consultaId}`)}>Ver minha consulta</Link>
    </Button>
  </motion.div>
);

/** Cartão para a consulta em andamento (comprovante já enviado). */
export const ComprovanteEmConferencia = ({ nome, tipo }: { nome: string; tipo: TipoPedido }) => (
  <Cartao>
    <p className="flex items-center gap-2 font-semibold text-emerald-700">
      <CheckCircle2 className="h-5 w-5" /> Comprovante recebido
    </p>
    <p className="mt-1 text-[0.95em] text-slate-600">A secretária confere o pagamento e o médico de plantão chama você pelo WhatsApp.</p>
    <a href={msgSecretaria(nome, tipo)} target="_blank" rel="noreferrer" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 font-semibold text-slate-700">
      <MessageCircle className="h-5 w-5 text-[#25D366]" /> Falar com a secretária
    </a>
  </Cartao>
);
