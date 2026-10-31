import { motion, useReducedMotion } from "motion/react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variante = "principal" | "secundario" | "perigo" | "fantasma";

const VARIANTE: Record<Variante, string> = {
  principal: "bg-primary text-primary-foreground hover:bg-primary/90 border-transparent",
  secundario: "bg-card text-foreground border-border hover:bg-secondary",
  perigo: "bg-card text-destructive border-destructive/25 hover:bg-destructive/5",
  fantasma: "bg-transparent text-muted-foreground border-transparent hover:bg-secondary",
};

interface BotaoProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onAnimationStart" | "onDragStart" | "onDragEnd" | "onDrag"> {
  variante?: Variante;
  tamanho?: "padrao" | "grande" | "icone";
  children?: ReactNode;
}

export function Botao({ variante = "secundario", tamanho = "padrao", className, children, ...props }: BotaoProps) {
  const reduzir = useReducedMotion();
  return (
    <motion.button
      type="button"
      whileTap={reduzir ? undefined : { scale: 0.975 }}
      transition={{ type: "spring", stiffness: 520, damping: 32 }}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-[10px] border font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-45",
        tamanho === "padrao" && "h-9 px-3.5 text-[13px]",
        tamanho === "grande" && "h-10.5 px-5 text-[13.5px]",
        tamanho === "icone" && "size-9",
        VARIANTE[variante],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

type Tom = "ok" | "ruim" | "atencao" | "neutro";

const TOM: Record<Tom, string> = {
  ok: "bg-ok-fundo text-[#14603c]",
  ruim: "bg-ruim-fundo text-[#9d332d]",
  atencao: "bg-atencao-fundo text-[#7f530f]",
  neutro: "bg-secondary text-muted-foreground",
};

export function Selo({ tom = "neutro", children, className }: { tom?: Tom; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[21px] items-center gap-1.5 rounded-full px-2 text-[11px] font-medium whitespace-nowrap",
        TOM[tom],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function tomDoResultado(resultado: string): Tom {
  if (resultado === "liberado") return "ok";
  if (resultado === "negado") return "ruim";
  return "atencao";
}

export function rotuloResultado(resultado: string): string {
  if (resultado === "liberado") return "liberado";
  if (resultado === "negado") return "negado";
  return "não reconhecido";
}

export function TituloPagina({ titulo, descricao, acoes }: { titulo: string; descricao?: string; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">{titulo}</h1>
        {descricao ? <p className="mt-1 text-[13px] text-muted-foreground">{descricao}</p> : null}
      </div>
      {acoes ? <div className="flex flex-wrap items-center gap-2.5">{acoes}</div> : null}
    </div>
  );
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? "";
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? "") : "";
  return (primeira + ultima).toUpperCase();
}

export function horaCurta(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function dataCurta(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
