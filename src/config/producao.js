// Configuração central de produtividade por perfil.
// Usada pelo formulário de RDO e pelos relatórios (PDF/consulta/detalhe).
// Os rótulos de atividade vêm de src/utils/formatters.js para evitar
// duplicação em toda a aplicação.

import { nomeAtividade } from "../utils/formatters.js";

export const CAMPOS_PRODUCAO_ENCARREGADO = [
  { campo: "escavacao", atividade: "escavacao", label: "Escavação" },
  { campo: "concretagem", atividade: "concretagem", label: "Concretagem" },
  { campo: "acabamento", atividade: "acabamento", label: "Acabamento" },
  {
    campo: "instalacaoModulo",
    atividade: "instalacao_modulo",
    label: "Instalação de módulo",
  },
  {
    campo: "instalacaoTerca",
    atividade: "instalacao_terca",
    label: "Instalação de terça",
  },
  {
    campo: "instalacaoTelha",
    atividade: "instalacao_telha",
    label: "Instalação de telha",
  },
];

export const CAMPOS_PRODUCAO_PINTURA = [
  { campo: "faixas", atividade: "faixas", label: "Faixas" },
  { campo: "copinhos", atividade: "copinhos", label: "Copinhos" },
  { campo: "modulos", atividade: "modulos", label: "Módulos" },
  { campo: "tercas", atividade: "tercas", label: "Terças" },
  { campo: "manutencao", atividade: "manutencao", label: "Manutenção" },
];

export function obterCamposProducao(perfil) {
  return perfil === "pintura"
    ? CAMPOS_PRODUCAO_PINTURA
    : CAMPOS_PRODUCAO_ENCARREGADO;
}

export function producaoInicial(perfil) {
  // String vazia (e não 0): o "0" fica só como placeholder visual, então
  // o encarregado não digita junto com um zero já existente.
  return Object.fromEntries(
    obterCamposProducao(perfil).map((campo) => [campo.campo, ""])
  );
}

// Reexportado para compatibilidade com arquivos que ainda importam daqui.
export { nomeAtividade };
