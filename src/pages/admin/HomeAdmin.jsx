import { useMemo } from "react";

import "./HomeAdmin.css";

// Datas no fuso LOCAL (toISOString usa UTC e erra à noite no Brasil)
function formatarDataLocal(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(
    data.getDate(),
  ).padStart(2, "0")}`;
}

function HomeAdmin({
  usuario,
  obras = [],
  rdos = [],
  usuarios = [],
  navegar,
  setEncarregadoSelecionado,
}) {
  // Nenhuma consulta aqui: tudo vem do App.jsx, que já carrega obras,
  // RDOs recentes e usuários no login/refresh. O dashboard só deriva
  // os números em memória.
  const {
    listaObrasEmAndamento,
    listaObrasPausadas,
    encarregados,
    pendentesHoje,
  } = useMemo(() => {
    const ontemData = new Date();
    ontemData.setDate(ontemData.getDate() - 1);
    const ontem = formatarDataLocal(ontemData);

    // Vínculos já consolidados pelo App (rdo_obra_encarregados + o
    // encarregado_id legado da obra) em `obra.encarregadosIds`.
    const vinculosEncarregados = obras.flatMap((obra) =>
      (obra.encarregadosIds || []).map((encarregadoId) => ({
        obra_id: obra.id,
        encarregado_id: encarregadoId,
      })),
    );

    const emAndamento = obras.filter((obra) => obra.status === "em_andamento");

    const pausadas = obras.filter((obra) => obra.status === "paralisada");

    // O usuário de pintura TAMBÉM é encarregado: ele entra no contador do
    // dashboard e na lista abaixo. Filtramos no JS (e não só no banco) para
    // não perder quem tem perfil com maiúscula/espaço ou ativo nulo.
    const candidatos = usuarios.filter((usuarioItem) => {
      const perfilNormalizado = String(usuarioItem.perfil || "")
        .toLowerCase()
        .trim();

      // Aceita variações comuns: "pintura", "pintor",
      // "encarregado_pintura", "encarregado-pintura", etc.
      const ehEncarregado =
        ["encarregado", "pintura"].includes(perfilNormalizado) ||
        perfilNormalizado.includes("pintura") ||
        perfilNormalizado.includes("pintor") ||
        perfilNormalizado.includes("encarregado");

      // Só exclui quem foi explicitamente desativado.
      // ativo = null conta como ativo.
      const estaAtivo = usuarioItem.ativo !== false;

      return ehEncarregado && estaAtivo;
    });

    const listaEncarregados = candidatos.map((encarregado) => {
      const obrasDoEncarregado = obras.filter(
        (obra) =>
          obra.encarregado_id === encarregado.id ||
          vinculosEncarregados.some(
            (v) =>
              v.obra_id === obra.id && v.encarregado_id === encarregado.id,
          ),
      );

      return {
        ...encarregado,

        obrasAtribuidas: obrasDoEncarregado.length,

        obras: obrasDoEncarregado,
      };
    });

    // RDOs pendentes de ONTEM: quem não enviou ontem falhou de verdade
    // (mostrar "hoje" geraria falsa pendência durante o dia).
    // Domingo não tem obra: se ontem foi domingo, não há pendências.
    const ontemFoiDomingo = ontemData.getDay() === 0;
    const pendentes = [];

    if (!ontemFoiDomingo) {
      obras
        .filter((obra) => obra.status === "em_andamento")
        .forEach((obra) => {
          const responsaveis = [
            ...new Set([
              ...(obra.encarregado_id ? [obra.encarregado_id] : []),
              ...vinculosEncarregados
                .filter((v) => v.obra_id === obra.id)
                .map((v) => v.encarregado_id),
            ]),
          ];

          responsaveis.forEach((encarregadoId) => {
            const enviou = rdos.some(
              (rdo) =>
                rdo.data === ontem &&
                String(rdo.obra_id) === String(obra.id) &&
                String(rdo.encarregado_id) === String(encarregadoId),
            );

            if (!enviou) {
              const enc = usuarios.find(
                (u) => String(u.id) === String(encarregadoId),
              );

              // Ignora usuários desativados (não cobra RDO de quem foi desligado)
              if (enc && enc.ativo === false) return;

              pendentes.push({
                obraId: obra.id,
                obraNome: obra.nome_condominio,
                encarregadoId,
                encarregadoNome: enc?.nome || "Sem nome",
                tipo:
                  enc &&
                  String(enc.perfil || "")
                    .toLowerCase()
                    .includes("pintura")
                    ? "🎨 Pintura"
                    : "🏗 Obra",
              });
            }
          });
        });
    }

    return {
      listaObrasEmAndamento: emAndamento,
      listaObrasPausadas: pausadas,
      encarregados: listaEncarregados,
      pendentesHoje: pendentes,
    };
  }, [obras, rdos, usuarios]);

  function abrirObrasDoEncarregado(encarregado) {
    setEncarregadoSelecionado(encarregado);

    navegar("obras-encarregado");
  }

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

  return (
    <>
      <div className="admin-resumo-topo">
        <div>
          <h2>
            👋 {obterSaudacao()}, {usuario.nome}
          </h2>
          <small>Visão geral · {dataHojeTexto}</small>
        </div>
        <span className="admin-resumo-badge">
          {listaObrasEmAndamento.length} obra(s) ativa(s) ·{" "}
          {pendentesHoje.length} pendente(s) de ontem
        </span>
      </div>
      <main className="admin-container">
        <section className="dashboard-grid">
          <div className="dashboard-card dashboard-card-lista">
            <div className="dashboard-icon">🏗</div>

            <span className="dashboard-label">Obras em andamento</span>

            <div className="obras-lista">
              {listaObrasEmAndamento.length > 0 ? (
                listaObrasEmAndamento.map((obra) => (
                  <span key={obra.id} className="lista-item">
                    {obra.nome_condominio}
                  </span>
                ))
              ) : (
                <span className="lista-vazia">Nenhuma obra em andamento</span>
              )}
            </div>
          </div>

          <div className="dashboard-card dashboard-card-lista">
            <div className="dashboard-icon">⏸️</div>

            <span className="dashboard-label">Obras pausadas</span>

            <div className="obras-lista">
              {listaObrasPausadas.length > 0 ? (
                listaObrasPausadas.map((obra) => (
                  <span key={obra.id} className="lista-item">
                    {obra.nome_condominio}
                  </span>
                ))
              ) : (
                <span className="lista-vazia">Sem obras pausadas</span>
              )}
            </div>
          </div>

          <div className="dashboard-card">
            <div className="dashboard-icon">⚠️</div>

            <span className="dashboard-label">Pendentes ontem</span>

            <div className="dashboard-number">{pendentesHoje.length}</div>
          </div>
        </section>
        {pendentesHoje.length > 0 && (
          <section className="section" style={{ marginTop: 24 }}>
            <div className="section-header">
              <h2>⚠️ RDOs pendentes de ontem</h2>
              <span>{pendentesHoje.length} pendência(s)</span>
            </div>
            <div className="pendentes-grid">
              {pendentesHoje.map((p, i) => (
                <article
                  className="pendente-card"
                  key={`${p.obraId}-${p.encarregadoId}-${i}`}
                >
                  <h3>🏗 {p.obraNome}</h3>
                  <p>
                    👷 {p.encarregadoNome} · {p.tipo}
                  </p>
                  <p>🔴 RDO não enviada ontem</p>
                </article>
              ))}
            </div>
          </section>
        )}
        <section className="encarregados">
          <h2>Encarregados</h2>
          <div className="encarregados-grid">
            {encarregados.map((encarregado) => (
              <article className="card-encarregado" key={encarregado.id}>
                <h3>{encarregado.nome}</h3>
                <p>
                  {String(encarregado.perfil || "")
                    .toLowerCase()
                    .trim() === "pintura"
                    ? "🎨 Pintura"
                    : "🏗 Encarregado"}
                </p>
                <p>
                  Obras:
                  {encarregado.obrasAtribuidas}
                </p>
                <button onClick={() => abrirObrasDoEncarregado(encarregado)}>
                  Ver obras
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export default HomeAdmin;
