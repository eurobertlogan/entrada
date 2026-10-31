import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { History, LayoutDashboard, ScanFace, Settings, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MorphingSearch, type MorphingSearchItem } from "@/components/motion/morphing-search";
import { Botao } from "@/components/ui/base";
import { ProvedorLoja, useLoja } from "@/lib/estado";
import { cn } from "@/lib/utils";
import { Ajustes } from "@/screens/Ajustes";
import { Cadastro } from "@/screens/Cadastro";
import { Painel } from "@/screens/Painel";
import { Pessoas } from "@/screens/Pessoas";
import { Registros } from "@/screens/Registros";
import { Verificar } from "@/screens/Verificar";

const ROTAS = [
  { id: "painel", nome: "Painel", Icone: LayoutDashboard },
  { id: "pessoas", nome: "Pessoas", Icone: Users },
  { id: "verificar", nome: "Verificar", Icone: ScanFace },
  { id: "registros", nome: "Registros", Icone: History },
  { id: "ajustes", nome: "Ajustes", Icone: Settings },
] as const;

function lerRota(): string[] {
  const bruto = location.hash.replace(/^#\/?/, "");
  const [caminho] = bruto.split("?");
  return (caminho ?? "").split("/").filter(Boolean);
}

function ir(rota: string) {
  location.hash = `#/${rota}`;
}

function Marca() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#16150f" />
      <path d="M11 24V8h10v16" fill="none" stroke="#f0a92a" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 24h20" stroke="rgba(244,241,233,.55)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Relogio() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return <span className="num text-[12px] text-muted-foreground">{agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>;
}

function Casca() {
  const { pessoas, carregando } = useLoja();
  const [caminho, setCaminho] = useState<string[]>(() => lerRota());
  const [telaGrande, setTelaGrande] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  const reduzir = useReducedMotion();

  useEffect(() => {
    const consulta = window.matchMedia("(min-width: 640px)");
    const aoMudar = () => setTelaGrande(consulta.matches);
    consulta.addEventListener("change", aoMudar);
    return () => consulta.removeEventListener("change", aoMudar);
  }, []);

  useEffect(() => {
    const aoTrocar = () => setCaminho(lerRota());
    window.addEventListener("hashchange", aoTrocar);
    return () => window.removeEventListener("hashchange", aoTrocar);
  }, []);

  const atual = caminho[0] || "painel";

  const itensBusca = useMemo<MorphingSearchItem[]>(
    () => [
      { id: "ir-painel", title: "Painel", description: "visão do dia", icon: LayoutDashboard, onSelect: () => ir("painel") },
      { id: "ir-pessoas", title: "Pessoas", description: "cadastros autorizados", icon: Users, onSelect: () => ir("pessoas") },
      { id: "ir-verificar", title: "Verificar", description: "leitura ao vivo", icon: ScanFace, onSelect: () => ir("verificar") },
      { id: "ir-registros", title: "Registros", description: "histórico", icon: History, onSelect: () => ir("registros") },
      { id: "ir-ajustes", title: "Ajustes", description: "limiar e dados", icon: Settings, onSelect: () => ir("ajustes") },
      ...pessoas.map<MorphingSearchItem>((pessoa) => ({
        id: `pessoa-${pessoa.id}`,
        title: pessoa.nome,
        description: [pessoa.unidade, pessoa.tipo].filter(Boolean).join(" · "),
        keywords: [pessoa.documento],
        icon: Users,
        onSelect: () => ir(`pessoas?busca=${encodeURIComponent(pessoa.nome)}`),
      })),
    ],
    [pessoas],
  );

  const tela =
    atual === "pessoas" && caminho[1] === "nova" ? (
      <Cadastro />
    ) : atual === "pessoas" ? (
      <Pessoas buscaInicial={new URLSearchParams(location.hash.split("?")[1] ?? "").get("busca") ?? ""} />
    ) : atual === "verificar" ? (
      <Verificar />
    ) : atual === "registros" ? (
      <Registros />
    ) : atual === "ajustes" ? (
      <Ajustes />
    ) : (
      <Painel />
    );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-border bg-card px-3 pt-4.5 pb-3.5 lg:flex">
        <button type="button" onClick={() => ir("painel")} className="mb-5 flex items-center gap-2.5 px-2 text-left">
          <Marca />
          <span className="text-[16px] font-semibold tracking-[-0.02em]">entrada</span>
        </button>
        <p className="px-2.5 pt-2 pb-1.5 text-[10.5px] font-medium tracking-[0.06em] text-muted-foreground uppercase">operação</p>
        <nav className="flex flex-col gap-0.5">
          {ROTAS.map(({ id, nome, Icone }) => (
            <button
              key={id}
              type="button"
              onClick={() => ir(id)}
              className={cn(
                "relative flex h-9 items-center gap-2.5 rounded-[9px] px-2.5 text-[13.5px] font-medium transition-colors",
                atual === id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {atual === id ? (
                <motion.span
                  layoutId="fundo-ativo"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-[9px] bg-secondary"
                />
              ) : null}
              <Icone className="relative size-[17px]" strokeWidth={1.7} />
              <span className="relative">{nome}</span>
              {id === "pessoas" && pessoas.length > 0 ? (
                <span className="num relative ml-auto grid h-[19px] min-w-5 place-items-center rounded-full bg-background px-1.5 text-[11px] text-muted-foreground">
                  {pessoas.length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="mt-auto grid gap-2.5 border-t border-border px-2 pt-3">
          <span className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <i className={cn("size-[7px] rounded-full", carregando ? "bg-muted-foreground" : "bg-ok")} />
            {carregando ? "carregando" : "pronto"}
          </span>
          <span className="flex items-center gap-2.5 text-[12.5px] text-muted-foreground">
            <span className="grid size-7 place-items-center rounded-full bg-secondary text-[11px] font-medium">P</span>
            portaria principal
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-border bg-background/85 px-4 backdrop-blur lg:px-6">
          <div className="min-w-0 flex-1 sm:max-w-[360px]">
            <MorphingSearch
              items={itensBusca}
              placeholder="buscar pessoa ou tela"
              shortcut={telaGrande ? "⌘K" : undefined}
              onSelect={(item) => item.onSelect?.()}
            />
          </div>
          <div className="ml-auto flex items-center gap-4">
            <Relogio />
            <Botao variante="principal" onClick={() => ir("verificar")} className="hidden sm:inline-flex">
              <ScanFace className="size-4" strokeWidth={1.8} />
              Verificar
            </Botao>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 pb-24 lg:px-6 lg:py-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${atual}/${caminho[1] ?? ""}`}
              initial={reduzir ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduzir ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {tela}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-1 border-t border-border bg-card px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] lg:hidden">
        {ROTAS.map(({ id, nome, Icone }) => (
          <button
            key={id}
            type="button"
            onClick={() => ir(id)}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-[10px] py-1.5 text-[10.5px]",
              atual === id ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <Icone className="size-5" strokeWidth={1.7} />
            {nome}
          </button>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  return (
    <ProvedorLoja>
      <Casca />
    </ProvedorLoja>
  );
}
