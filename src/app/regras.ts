/**
 * Regra de remédios do Dr. Roberto (22/12/2026, substitui a anterior):
 *   - NÃO PODE: receita azul (B) nem amarela (A). Trava automática no app e no painel.
 *   - PODE, sempre com avaliação médica e sem prometer a receita:
 *     antidepressivos e outros controlados de receita branca (triagem extra de
 *     humor e risco) e antibióticos (consulta nova, tipo "consulta").
 * As listas não são completas: a decisão final é sempre do médico.
 */

export type Categoria = "receita_a" | "receita_b" | "antidepressivo" | "antibiotico";
export type MotivoBloqueio = "receita_a" | "receita_b";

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

export const ROTULO_BLOQUEIO: Record<MotivoBloqueio, string> = {
  receita_a: "receita amarela (A)",
  receita_b: "receita azul (B)",
};

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const BLOQUEADAS: Categoria[] = ["receita_a", "receita_b"];

/** Categoria do remédio pelo nome (ou null se não está em nenhuma lista). */
export const categoria = (nome: string): Categoria | null => {
  const n = normalizar(nome);
  for (const [cat, lista] of Object.entries(LISTAS) as [Categoria, string[]][]) {
    if (lista.some((p) => new RegExp(`\\b${p}`).test(n))) return cat;
  }
  return null;
};

/** Devolve o motivo se o nome bate com remédio que o app não renova (só receita azul ou amarela). */
export const motivoBloqueio = (nome: string): MotivoBloqueio | null => {
  const c = categoria(nome);
  return c && BLOQUEADAS.includes(c) ? (c as MotivoBloqueio) : null;
};

export const ehAntidepressivo = (nome: string) => categoria(nome) === "antidepressivo";
export const ehAntibiotico = (nome: string) => categoria(nome) === "antibiotico";

/** Palavras do chat que indicam pedido de remédio de receita azul ou amarela. */
export const textoMencionaBloqueado = (texto: string) => {
  const n = normalizar(texto);
  if (/tarja preta|receita (azul|amarela)|calmante|remedio (para|pra) dormir/.test(n)) return true;
  return n.split(/[^a-z0-9]+/).some((palavra) => palavra.length > 4 && motivoBloqueio(palavra) !== null);
};

const normalizarTexto = normalizar;
/** Chat fala de antibiótico ou infecção (vira consulta nova). */
export const textoMencionaAntibiotico = (texto: string) => {
  const n = normalizarTexto(texto);
  return /antibiotic|infecc|infecao|garganta inflamada|dor de ouvido|urina ardendo|ardencia (ao|para) urinar/.test(n) || n.split(/[^a-z0-9]+/).some((p) => p.length > 4 && ehAntibiotico(p));
};
