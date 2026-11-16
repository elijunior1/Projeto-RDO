import { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(
    (mensagem, tipo = "info", duracao = 4000) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, mensagem, tipo, duracao }]);
      return id;
    },
    []
  );

  const removerToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // eslint-disable-next-line no-unused-vars
  const mostrarSucesso = useCallback(
    (mensagem, duracao) => addToast(mensagem, "sucesso", duracao),
    [addToast]
  );

  const mostrarErro = useCallback(
    (mensagem, duracao) => addToast(mensagem, "erro", duracao),
    [addToast]
  );

  // eslint-disable-next-line no-unused-vars
  const mostrarAviso = useCallback(
    (mensagem, duracao) => addToast(mensagem, "aviso", duracao),
    [addToast]
  );

  // eslint-disable-next-line no-unused-vars
  const mostrarInfo = useCallback(
    (mensagem, duracao) => addToast(mensagem, "info", duracao),
    [addToast]
  );

  const valor = {
    toasts,
    mostrarSucesso,
    mostrarErro,
    mostrarAviso,
    mostrarInfo,
    removerToast,
  };

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <ToastList toasts={toasts} removerToast={removerToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const contexto = useContext(ToastContext);
  if (!contexto) {
    throw new Error("useToast deve ser usado dentro de um ToastProvider");
  }
  return contexto;
}

function ToastList({ toasts, removerToast }) {
  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        pointerEvents: "none",
      }}
    >
      {toasts.map((toast) => {
        const id = toast.id;
        const timer = setTimeout(() => removerToast(id), toast.duracao);

        const cores = {
          sucesso: { bg: "#10b981", text: "#ffffff" },
          erro: { bg: "#ef4444", text: "#ffffff" },
          aviso: { bg: "#f59e0b", text: "#1f2421" },
          info: { bg: "#3b82f6", text: "#ffffff" },
        };
        const cor = cores[toast.tipo] || cores.info;

        return (
          <div
            key={id}
            style={{
              background: cor.bg,
              color: cor.text,
              padding: "12px 16px",
              borderRadius: 8,
              boxShadow:
                "0 10px 25px rgba(0,0,0,0.2), 0 4px 6px rgba(0,0,0,0.1)",
              fontFamily:
                'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
              fontSize: "14px",
              minWidth: 260,
              maxWidth: 400,
              lineHeight: 1.4,
              pointerEvents: "auto",
              animation: "slideIn 0.3s ease-out",
            }}
          >
            {toast.mensagem}
          </div>
        );
      })}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default ToastProvider;
