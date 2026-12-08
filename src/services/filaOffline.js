// Fila offline de RDOs: salva no aparelho quando não há internet
// e tenta enviar automaticamente quando a conexão voltar.
const CHAVE = "rdo_fila_offline";

export function lerFila() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) || "[]");
  } catch {
    return [];
  }
}

function gravarFila(fila) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(fila));
  } catch (erro) {
    console.error("Erro ao gravar fila offline:", erro);
  }
}

export function enfileirarRDO(payload) {
  const fila = lerFila();
  // Evita duplicar a mesma RDO (obra + pessoa + data) na fila
  const jaExiste = fila.some(
    (item) =>
      String(item.obra_id) === String(payload.obra_id) &&
      String(item.encarregado_id) === String(payload.encarregado_id) &&
      item.data === payload.data
  );
  if (jaExiste) return false;
  fila.push({ ...payload, enfileiradoEm: new Date().toISOString() });
  gravarFila(fila);
  return true;
}

export function ehErroDeRede(erro) {
  const msg = String(erro?.message || erro || "");
  return (
    !navigator.onLine ||
    (erro?.name === "TypeError" && /fetch|network|load failed/i.test(msg)) ||
    /failed to fetch|network|offline|load failed/i.test(msg)
  );
}

export function ehDuplicada(erro) {
  return (
    erro?.code === "23505" ||
    /duplicate key|rdos_obra_encarregado_data_uidx/i.test(erro?.message || "")
  );
}

async function enviarPayload(supabase, payload) {
  const { error: rdoError } = await supabase.rpc("criar_rdo", {
    p_obra_id: payload.obra_id,
    p_data: payload.data,
    p_observacoes: payload.observacoes || null,
    p_producao: payload.producaoParaSalvar || [],
    p_efetivo: payload.efetivoParaSalvar || [],
    p_motivos: payload.motivosParaSalvar || [],
    p_materiais: payload.materiaisParaSalvar || [],
  });
  if (rdoError) throw rdoError;
}

// Processa a fila. Retorna quantas foram enviadas.
export async function processarFila(supabase) {
  if (!navigator.onLine) return 0;
  const fila = lerFila();
  if (fila.length === 0) return 0;

  let enviadas = 0;
  const restantes = [];

  for (const item of fila) {
    try {
      await enviarPayload(supabase, item);
      enviadas += 1;
    } catch (erro) {
      console.error("Erro ao enviar RDO da fila:", erro);
      if (ehDuplicada(erro)) {
        // Já foi enviada (ou outro aparelho enviou) — remove da fila
        enviadas += 1;
      } else if (ehErroDeRede(erro)) {
        restantes.push(item);
      } else {
        // Erro não-rede: mantém na fila para revisão manual
        restantes.push(item);
      }
    }
  }

  gravarFila(restantes);
  return enviadas;
}
