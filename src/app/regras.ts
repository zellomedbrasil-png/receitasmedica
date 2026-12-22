/**
 * Remédios que o app NÃO renova (regras do Dr. Roberto, 22/12/2026, e CLAUDE.md):
 *   - nunca receita azul (B) nem amarela (A);
 *   - antidepressivos ficam fora no lançamento, até a receita digital estar
 *     integrada ao SNCR da Anvisa;
 *   - antibióticos não são renovados.
 * A lista serve de trava automática (paciente e painel). Ela não é completa:
 * a decisão final é sempre do médico. Para incluir um nome, acrescente abaixo.
 */

export type MotivoBloqueio = "receita_a" | "receita_b" | "antidepressivo" | "antibiotico";

const LISTAS: Record<MotivoBloqueio, string[]> = {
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
  antidepressivo: "antidepressivo (fora do app no lançamento)",
  antibiotico: "antibiótico",
};

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Devolve o motivo se o nome bate com um remédio que o app não renova. */
export const motivoBloqueio = (nome: string): MotivoBloqueio | null => {
  const n = normalizar(nome);
  for (const [motivo, lista] of Object.entries(LISTAS) as [MotivoBloqueio, string[]][]) {
    if (lista.some((p) => new RegExp(`\\b${p}`).test(n))) return motivo;
  }
  return null;
};

/** Palavras do chat que indicam pedido de remédio fora do app. */
export const textoMencionaBloqueado = (texto: string) => {
  const n = normalizar(texto);
  if (/tarja preta|receita (azul|amarela)|controlad|antidepressiv|antibiotic|calmante|remedio (para|pra) dormir/.test(n)) return true;
  return n.split(/[^a-z0-9]+/).some((palavra) => palavra.length > 4 && motivoBloqueio(palavra) !== null);
};
