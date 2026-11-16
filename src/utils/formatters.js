// Utils compartilhados por toda a aplicação RDO.
// Centraliza formatação de dados, rótulos de atividade e totais,
// evitando duplicação de código em ConsultaRDO, RelatorioRDO,
// DetalheRDO, RdoPdfTemplate e config/producao.

export const ATIVIDADES_LABEL = {
  escavacao: "Escavação",
  concretagem: "Concretagem",
  acabamento: "Acabamento",
  instalacao_modulo: "Instalação de Módulo",
  instalacao_terca: "Instalação de Terça",
  instalacao_telha: "Instalação de Telha",
  faixas: "Faixas",
  copinhos: "Copinhos",
  modulos: "Módulos",
  tercas: "Terças",
  manutencao: "Manutenção",
};

export const MOTIVOS_LABEL = {
  chuva: "Chuva",
  falta_equipamento: "Falta de equipamento",
  falta_material: "Falta de material",
  falta_mao_de_obra: "Falta de mão de obra",
  condicoes_climaticas: "Condições climáticas",
  interferencia_terceiros: "Interferência de terceiros",
  retrabalho: "Retrabalho",
  outros: "Outros",
};

export function nomeAtividade(atividade) {
  return ATIVIDADES_LABEL[atividade] || atividade;
}

export function nomeMotivo(motivo) {
  return MOTIVOS_LABEL[motivo] || motivo;
}

export function formatarDataBR(data) {
  if (!data) return "";
  const [ano, mes, dia] = String(data).split("-");
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataPtBR(data) {
  if (!data) return "Não informado";
  const [ano, mes, dia] = String(data).split("-");
  return `${dia}/${mes}/${ano}`;
}

export function obterTotalProducao(rdo) {
  return (rdo?.rdo_producao || []).reduce(
    (total, item) => total + Number(item.quantidade || 0),
    0
  );
}

export function obterTotalPresentes(rdo) {
  return (rdo?.rdo_efetivo || []).filter(
    (item) => item.presenca === "presente"
  ).length;
}

export function obterTotalAusentes(rdo) {
  return (rdo?.rdo_efetivo || []).filter(
    (item) => item.presenca === "ausente"
  ).length;
}

export function obterTotalEfetivo(rdo) {
  return (rdo?.rdo_efetivo || []).length;
}

// Aliases para compatibilidade com código existente
export const obterPresentes = obterTotalPresentes;
export const obterAusentes = obterTotalAusentes;

export function obterQuantidadeAtividade(rdo, atividade) {
  return (rdo?.rdo_producao || [])
    .filter((p) => p.atividade === atividade)
    .reduce((total, p) => total + Number(p.quantidade || 0), 0);
}

export function obterProducaoPorAtividade(rdo) {
  const atividades = [
    "escavacao",
    "concretagem",
    "acabamento",
    "instalacao_modulo",
    "instalacao_terca",
    "instalacao_telha",
    "faixas",
    "copinhos",
    "modulos",
    "tercas",
    "manutencao",
  ];
  const producao = {};
  atividades.forEach((atividade) => {
    const qtd = obterQuantidadeAtividade(rdo, atividade);
    if (qtd > 0) {
      producao[atividade] = qtd;
    }
  });
  return producao;
}

export function obterMotivos(rdo) {
  return (rdo?.rdo_motivos || [])
    .map((item) => item.motivo)
    .filter(Boolean)
    .join(", ");
}

export function obterColaboradoresPorPresenca(rdo, presenca) {
  return (rdo?.rdo_efetivo || [])
    .filter((item) => item.presenca === presenca)
    .map((item) => item.rdo_colaboradores?.nome || "Colaborador não informado")
    .filter(Boolean);
}

export function limparNomeArquivo(nome) {
  return String(nome || "obra")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "_");
}

export function textoSeguro(valor) {
  if (valor === null || valor === undefined || valor === "") return "-";
  return String(valor);
}

export function formatarNumero(valor) {
  const numero = Number(valor || 0);
  return Number.isInteger(numero) ? String(numero) : numero.toFixed(2);
}
