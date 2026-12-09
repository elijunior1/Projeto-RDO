import { useState } from "react";

import "./SelecionarObraRDO.css";

function SelecionarObraRDO({
  obras,
  rdos = [],
  navegar,
  setObraSelecionada,
  usuario,
}) {
  const [busca, setBusca] = useState("");

  const obrasFiltradas = obras.filter((obra) =>
    obra.nome_condominio
      ?.toLowerCase()
      .includes(busca.toLowerCase())
  );

  function obterSaudacao() {
    const hora = new Date().getHours();
    if (hora < 12) {
      return "Bom dia";
    }
    if (hora < 18) {
      return "Boa tarde";
    }
    return "Boa noite";
  }

  const dataHojeTexto = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  function abrirConsulta(obra) {
    setObraSelecionada(obra);
    navegar("consulta-rdo");
  }

  function abrirRelatorio(obra) {
    setObraSelecionada(obra);
    navegar("relatorio-rdo");
  }

  // Data (dd/mm/aaaa) da RDO mais recente da obra.
  // `rdos` vem do App e cada item traz `obra_id` + `data`.
  function obterUltimaRdo(obraId) {
    const dataMaisRecente = rdos
      .filter((rdo) => String(rdo.obra_id) === String(obraId) && rdo.data)
      .map((rdo) => String(rdo.data).slice(0, 10))
      .sort()
      .pop();

    if (!dataMaisRecente) {
      return "Nenhuma RDO";
    }

    const [ano, mes, dia] = dataMaisRecente.split("-");

    if (!ano || !mes || !dia) {
      return dataMaisRecente;
    }

    return `${dia}/${mes}/${ano}`;
  }

  return (
    <div className="app-content">
      <div className="admin-resumo-topo">
        <div>
          <h2>
            👋 {obterSaudacao()}, {usuario?.nome}
          </h2>
          <small>Consulta de RDOs · {dataHojeTexto}</small>
        </div>
        <span className="admin-resumo-badge">
          {obras.length} obra(s) disponível(is)
        </span>
      </div>

      <div className="form-group">
        <input
          type="text"
          placeholder="Buscar condomínio..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="obras-grid">
        {obrasFiltradas.map((obra) => (
          <div key={obra.id} className="obra-card">
            <div className="obra-card-header">
              <h3>{obra.nome_condominio}</h3>
            </div>
            <p>👥 {obra.equipe?.nome || "Sem equipe"}</p>
            <p>👷 {obra.encarregado?.nome || "Sem encarregado"}</p>
            <p>📋 Última RDO: {obterUltimaRdo(obra.id)}</p>
            <div className="obra-card-actions">
              <button
                className="btn btn-primary"
                onClick={() => abrirConsulta(obra)}
              >
                📋 Consultar RDOs
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => abrirRelatorio(obra)}
              >
                📊 Relatório
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SelecionarObraRDO;
