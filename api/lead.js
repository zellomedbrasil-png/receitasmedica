/**
 * Recebe o cadastro do quiz (nome e telefone) antes de abrir o WhatsApp.
 *
 * Encaminha o lead para a URL na variável de ambiente LEAD_WEBHOOK_URL
 * (planilha do Google via Apps Script, Make, Zapier etc.), configurada no
 * painel da Vercel. Sem a variável, o lead fica só no log da função.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const limpar = (v, max) => String(v ?? "").trim().slice(0, max);
  const nome = limpar(body?.nome, 120);
  const telefone = limpar(body?.telefone, 20).replace(/\D/g, "");
  if (nome.length < 2 || telefone.length < 10 || telefone.length > 13) {
    return res.status(400).json({ ok: false, erro: "dados_invalidos" });
  }

  const lead = {
    nome,
    telefone,
    resultado: limpar(body?.resultado, 40),
    remedio: limpar(body?.remedio, 40),
    origem: limpar(body?.origem, 200),
    recebido_em: new Date().toISOString(),
  };

  const destino = process.env.LEAD_WEBHOOK_URL;
  if (!destino) {
    console.log("lead_quiz", JSON.stringify(lead));
    return res.status(200).json({ ok: true, encaminhado: false });
  }

  try {
    const r = await fetch(destino, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!r.ok) console.error("lead_webhook_status", r.status);
  } catch (e) {
    console.error("lead_webhook_erro", e instanceof Error ? e.message : e);
  }
  return res.status(200).json({ ok: true, encaminhado: true });
}
