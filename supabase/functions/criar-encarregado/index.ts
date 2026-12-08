// ============================================================
// Edge Function: criar-encarregado
// Cria o usuário de login (Auth) + o perfil em `usuarios`
// de uma vez, SEM precisar copiar UUID do banco.
//
// Deploy:  supabase functions deploy criar-encarregado
//
// CORS: configure as origens permitidas (além de localhost) em
//   supabase secrets set ALLOWED_ORIGINS="https://seu-app.vercel.app"
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Origens de desenvolvimento liberadas por padrão. Produção vem da env.
const ORIGENS_PADRAO = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const ORIGENS_PERMITIDAS = [
  ...(Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((origem) => origem.trim())
    .filter(Boolean),
  ...ORIGENS_PADRAO,
];

function corsHeaders(origem: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };

  if (origem) {
    headers["Access-Control-Allow-Origin"] = origem;
  }

  return headers;
}

function json(body: unknown, status = 200, origem: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origem), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const origem = req.headers.get("Origin");

  // Só aceita chamadas das origens conhecidas. Requisições sem Origin
  // (server-to-server/curl) não usam CORS e seguem normalmente.
  if (origem && !ORIGENS_PERMITIDAS.includes(origem)) {
    return new Response(JSON.stringify({ error: "Origem não autorizada." }), {
      status: 403,
      headers: { "Content-Type": "application/json", Vary: "Origin" },
    });
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origem) });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const { nome, email, senha, perfil, ativo } = await req.json();

    const nomeLimpo = String(nome || "").trim();
    const emailLimpo = String(email || "").trim().toLowerCase();
    const perfilLimpo = perfil === "pintura" ? "pintura" : "encarregado";

    if (!nomeLimpo) return json({ error: "Informe o nome." }, 400, origem);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo))
      return json({ error: "E-mail inválido." }, 400, origem);
    if (!senha || String(senha).length < 6)
      return json(
        { error: "Senha precisa de no mínimo 6 caracteres." },
        400,
        origem,
      );

    // 1) Quem está chamando precisa ser admin ativo
    const authHeader = req.headers.get("Authorization") || "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user)
      return json({ error: "Não autenticado." }, 401, origem);

    const { data: adminRow } = await userClient
      .from("usuarios")
      .select("id, perfil, ativo")
      .eq("id", user.id)
      .single();

    if (!adminRow || adminRow.perfil !== "admin" || adminRow.ativo === false) {
      return json(
        { error: "Somente admin pode criar encarregados." },
        403,
        origem,
      );
    }

    // 2) Criar o usuário de login
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email: emailLimpo,
        password: String(senha),
        email_confirm: true,
        user_metadata: { nome: nomeLimpo, perfil: perfilLimpo },
      });

    if (createError || !created?.user) {
      // E-mail já cadastrado: NÃO redefine senha silenciosamente.
      // O admin deve usar outro e-mail ou o fluxo de redefinição.
      const mensagem = createError?.message || "";
      let jaExiste = /already|exists|registered|duplicate/i.test(mensagem);

      if (!jaExiste) {
        const { data: lista } = await adminClient.auth.admin.listUsers({
          page: 1,
          per_page: 1000,
        });
        jaExiste = Boolean(
          lista?.users?.some(
            (u) => u.email?.toLowerCase() === emailLimpo,
          ),
        );
      }

      if (jaExiste) {
        return json(
          {
            error:
              "E-mail já cadastrado. Use outro e-mail ou redefina a senha pelo painel de usuários.",
          },
          409,
          origem,
        );
      }

      return json(
        { error: mensagem || "Erro ao criar usuário de login." },
        400,
        origem,
      );
    }

    const authUser = created.user;

    // 3) Criar/atualizar o perfil em public.usuarios
    const linha = {
      id: authUser.id,
      nome: nomeLimpo,
      email: emailLimpo,
      perfil: perfilLimpo,
      ativo: ativo !== false,
    };

    const { data: perfilSalvo, error: perfilError } = await adminClient
      .from("usuarios")
      .upsert([linha], { onConflict: "id" })
      .select()
      .single();

    if (perfilError) {
      // Desfaz o usuário de Auth para não deixar login órfão.
      await adminClient.auth.admin.deleteUser(authUser.id).catch(() => {});
      return json(
        { error: perfilError.message || "Erro ao salvar perfil." },
        400,
        origem,
      );
    }

    return json({ perfil: perfilSalvo }, 200, origem);
  } catch (erro) {
    console.error("criar-encarregado:", erro);
    return json(
      { error: "Erro interno ao criar encarregado." },
      500,
      origem,
    );
  }
});
