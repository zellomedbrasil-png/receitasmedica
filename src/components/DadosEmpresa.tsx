import { CONTATO_EMPRESA } from "@/lib/legal";
import { EMPRESA, RESPONSAVEL_TECNICO } from "@/lib/receitas";

/** Identificação da empresa nos rodapés (Res. CFM 2.336/2023). */
const DadosEmpresa = ({ className = "" }: { className?: string }) => (
  <div className={className}>
    <p>
      {EMPRESA.razaoSocial} · CNPJ {EMPRESA.cnpj} · {CONTATO_EMPRESA}
    </p>
    <p>Diretor técnico: {RESPONSAVEL_TECNICO}</p>
  </div>
);

export default DadosEmpresa;
