/**
 * Regra de remédios do Dr. Roberto (31/12/2026, substitui a de 22/12/2026):
 *   - PODE, sempre com avaliação médica e sem prometer a receita: receita azul (B)
 *     e amarela (A), antidepressivos e outros controlados de receita branca
 *     (triagem extra de humor e risco) e antibióticos (consulta nova, tipo "consulta").
 *   - Azul e amarela não são mais travadas. O painel só avisa o médico que o item
 *     exige Notificação de Receita (numeração da Vigilância e plataforma integrada
 *     ao SNCR, RDC Anvisa 1.000/2025).
 * As listas não são completas: a decisão final é sempre do médico.
 */

export type Categoria = "receita_a" | "receita_b" | "antidepressivo" | "antibiotico";
export type TipoNotificacao = "receita_a" | "receita_b";

const LISTAS: Record<Categoria, string[]> = {
  // Lista A (receita amarela): opioides e estimulantes
  receita_a: [
    "morfina", "oxicodona", "metadona", "fentanil", "buprenorfina", "tapentadol", "hidromorfona", "petidina", "meperidina", "codeina",
    "metilfenidato", "ritalina", "concerta", "lisdexanfetamina", "venvanse", "anfepramona", "femproporex",
  ],
  // Lista B (receita azul): benzodiazepínicos, hipnóticos e anorexígenos
  receita_b: [
    "alprazolam", "frontal", "clonazepam", "rivotril", "diazepam", "valium", "lorazepam", "lorax", "bromazepam", "lexotan",
    "midazolam", "dormonid", "flunitrazepam", "nitrazepam", "clobazam", "cloxazolam", "estazolam", "flurazepam",
    "zolpidem", "stilnox", "zopiclona", "eszopiclona", "sibutramina", "fenobarbital", "gardenal",
  ],
  antidepressivo: [
    "sertralina", "fluoxetina", "paroxetina", "citalopram", "escitalopram", "fluvoxamina", "venlafaxina", "desvenlafaxina", "duloxetina",
    "bupropiona", "mirtazapina", "trazodona", "amitriptilina", "nortriptilina", "imipramina", "clomipramina", "vortioxetina", "agomelatina",
    "tranilcipromina", "zoloft", "prozac", "lexapro", "pristiq", "cymbalta", "wellbutrin", "brintellix", "valdoxan", "donaren", "tryptanol", "pamelor",
  ],
  antibiotico: [
    "amoxicilina", "azitromicina", "cefalexina", "ciprofloxacino", "levofloxacino", "moxifloxacino", "claritromicina", "doxiciclina",
    "sulfametoxazol", "bactrim", "nitrofurantoina", "metronidazol", "clindamicina", "cefuroxima", "ceftriaxona", "penicilina", "benzetacil",
  ],
};

export const ROTULO_NOTIFICACAO: Record<TipoNotificacao, string> = {
  receita_a: "Notificação de Receita A (amarela)",
  receita_b: "Notificação de Receita B (azul)",
};

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const NOTIFICACOES: Categoria[] = ["receita_a", "receita_b"];

/** Categoria do remédio pelo nome (ou null se não está em nenhuma lista). */
export const categoria = (nome: string): Categoria | null => {
  const n = normalizar(nome);
  for (const [cat, lista] of Object.entries(LISTAS) as [Categoria, string[]][]) {
    if (lista.some((p) => new RegExp(`\\b${p}`).test(n))) return cat;
  }
  return null;
};

/** Remédio de receita azul ou amarela: exige Notificação de Receita (aviso ao médico, não trava). */
export const exigeNotificacao = (nome: string): TipoNotificacao | null => {
  const c = categoria(nome);
  return c && NOTIFICACOES.includes(c) ? (c as TipoNotificacao) : null;
};

export const ehAntidepressivo = (nome: string) => categoria(nome) === "antidepressivo";
export const ehAntibiotico = (nome: string) => categoria(nome) === "antibiotico";

/** Palavras do chat que indicam pedido de remédio de receita azul ou amarela. */
export const textoMencionaNotificacao = (texto: string) => {
  const n = normalizar(texto);
  if (/tarja preta|receita (azul|amarela)|calmante|remedio (para|pra) dormir/.test(n)) return true;
  return n.split(/[^a-z0-9]+/).some((palavra) => palavra.length > 4 && exigeNotificacao(palavra) !== null);
};

const normalizarTexto = normalizar;
/** Chat fala de antibiótico ou infecção (vira consulta nova). */
export const textoMencionaAntibiotico = (texto: string) => {
  const n = normalizarTexto(texto);
  return /antibiotic|infecc|infecao|garganta inflamada|dor de ouvido|urina ardendo|ardencia (ao|para) urinar/.test(n) || n.split(/[^a-z0-9]+/).some((p) => p.length > 4 && ehAntibiotico(p));
};
