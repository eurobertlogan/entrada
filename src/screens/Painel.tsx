import { motion } from "motion/react";
import { ArrowRight, ScanFace, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AvatarGroup } from "@/components/motion/avatar-group";
import { BarChart, BarChartPlot, BarChartTooltip } from "@/components/charts/bar-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/motion/card";
import { NotificationStack, type NotificationStackItem } from "@/components/motion/notification-stack";
import { PullToRefresh } from "@/components/motion/pull-to-refresh";
import { Timeline, type TimelineEvent } from "@/components/motion/timeline";
import { Botao, Selo, horaCurta, iniciais, rotuloResultado, tomDoResultado } from "@/components/ui/base";
import { useLoja } from "@/lib/estado";
import type { Evento } from "@/lib/tipos";

function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

function mesmoDia(iso: string): boolean {
  const data = new Date(iso);
  const hoje = new Date();
  return data.getDate() === hoje.getDate() && data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
}

function Metrica({
  titulo,
  valor,
  legenda,
  atraso,
  children,
}: {
  titulo: string;
  valor: number;
  legenda: string;
  atraso: number;
  children?: React.ReactNode;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: atraso, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
      <Card className="flex h-full min-h-[158px] flex-col gap-2 bg-card py-4.5">
        <CardHeader className="flex items-center gap-2.5 px-4.5">
          <CardTitle className="text-[13.5px] font-semibold">{titulo}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-2 px-4.5">
          <span className="num text-[28px] leading-none font-semibold tracking-[-0.035em]">{valor}</span>
          <span className="text-[12px] text-muted-foreground">{legenda}</span>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-2 text-[11.5px] text-muted-foreground">{children}</div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Ponto({ tom, children }: { tom: "ok" | "ruim" | "atencao"; children: React.ReactNode }) {
  const cor = tom === "ok" ? "bg-ok" : tom === "ruim" ? "bg-ruim" : "bg-atencao";
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className={`size-1.5 rounded-full ${cor}`} />
      {children}
    </span>
  );
}

export function Painel() {
  const { pessoas, eventos, ajustes, recarregar } = useLoja();
  const [telaGrande, setTelaGrande] = useState(() => window.matchMedia("(min-width: 768px)").matches);

  useEffect(() => {
    const consulta = window.matchMedia("(min-width: 768px)");
    const aoMudar = () => setTelaGrande(consulta.matches);
    consulta.addEventListener("change", aoMudar);
    return () => consulta.removeEventListener("change", aoMudar);
  }, []);

  const hoje = useMemo(() => eventos.filter((evento) => mesmoDia(evento.quando)), [eventos]);
  const liberados = hoje.filter((evento) => evento.resultado === "liberado").length;
  const negados = hoje.filter((evento) => evento.resultado === "negado").length;
  const desconhecidos = hoje.filter((evento) => evento.resultado === "desconhecido").length;
  const ativos = pessoas.filter((pessoa) => pessoa.ativo).length;
  const capturas = pessoas.reduce((soma, pessoa) => soma + pessoa.descritores.length, 0);
  const vazio = pessoas.length === 0;

  const semana = useMemo(() => {
    const nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
    return Array.from({ length: 7 }, (_, indice) => {
      const dia = new Date();
      dia.setHours(0, 0, 0, 0);
      dia.setDate(dia.getDate() - (6 - indice));
      const proximo = new Date(dia);
      proximo.setDate(proximo.getDate() + 1);
      const total = eventos.filter((evento) => {
        const quando = new Date(evento.quando).getTime();
        return quando >= dia.getTime() && quando < proximo.getTime();
      }).length;
      return { rotulo: nomes[dia.getDay()] ?? "", total };
    });
  }, [eventos]);

  const semanaTotal = semana.reduce((soma, dia) => soma + dia.total, 0);

  const eventosTimeline = useMemo<TimelineEvent[]>(
    () =>
      eventos.slice(0, 12).map((evento: Evento) => ({
        id: evento.id,
        date: evento.quando,
        title: evento.nome ?? "não identificado",
        media: (
          <div className="flex h-24 w-full items-center justify-center rounded-[10px] bg-secondary">
            {evento.pessoaId ? (
              <span className="text-[26px] font-medium text-muted-foreground">{iniciais(evento.nome ?? "?")}</span>
            ) : (
              <ScanFace className="size-8 text-muted-foreground/60" strokeWidth={1.4} />
            )}
          </div>
        ),
        meta: (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              {horaCurta(evento.quando)}
              {evento.distancia !== null ? ` · ${evento.distancia.toFixed(3).replace(".", ",")}` : ""}
            </span>
            <Selo tom={tomDoResultado(evento.resultado)}>{rotuloResultado(evento.resultado)}</Selo>
          </div>
        ),
      })),
    [eventos],
  );

  const membros = pessoas.map((pessoa) => ({ id: pessoa.id, name: pessoa.nome, src: pessoa.foto ?? undefined }));

  const pendencias = useMemo<NotificationStackItem[]>(() => {
    const lista: NotificationStackItem[] = [];
    const poucas = pessoas.filter((pessoa) => pessoa.descritores.length < 3).length;

    if (pessoas.length === 0) {
      lista.push({ id: "sem-cadastro", title: "Nenhum rosto cadastrado", description: "Cadastre a primeira pessoa para o motor reconhecer." });
    }
    if (poucas > 0) {
      lista.push({
        id: "poucas-capturas",
        title: `${poucas} ${poucas === 1 ? "cadastro com poucas capturas" : "cadastros com poucas capturas"}`,
        description: "Menos de três ângulos reduz a precisão do reconhecimento.",
      });
    }
    if (!ajustes.provaDeVida) {
      lista.push({ id: "prova-de-vida", title: "Prova de vida desligada", description: "A leitura aceita uma foto parada na frente da câmera." });
    }
    if (desconhecidos > 0) {
      lista.push({
        id: "sem-correspondencia",
        title: `${desconhecidos} ${desconhecidos === 1 ? "leitura sem correspondência" : "leituras sem correspondência"} hoje`,
        description: "Revise os registros ou recapture o cadastro dessas pessoas.",
      });
    }
    if (eventos.length === 0) {
      lista.push({ id: "sem-leituras", title: "Sem leituras registradas", description: "Abra a verificação para registrar a primeira passagem." });
    }
    return lista;
  }, [pessoas, ajustes.provaDeVida, eventos.length, desconhecidos]);

  return (
    <PullToRefresh onRefresh={recarregar} pullingLabel="Puxe para atualizar" releaseLabel="Solte para atualizar" refreshingLabel="Atualizando">
    <div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="mb-6 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">{saudacao()}</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })} · portaria principal
          </p>
        </div>
        {vazio ? (
          <Botao variante="principal" onClick={() => (location.hash = "#/pessoas/nova")}>
            <UserPlus className="size-4" strokeWidth={1.8} />
            Cadastrar pessoa
          </Botao>
        ) : (
          <NotificationStack
            items={pendencias}
            className="w-full max-w-[340px]"
            collapsedLabel="Pendências"
            expandedLabel="Ver todas"
            emptyLabel="Tudo em ordem"
            onExpandedChange={undefined}
          />
        )}
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Metrica titulo="Leituras" valor={hoje.length} legenda={`no dia · ${ativos} ${ativos === 1 ? "pessoa autorizada" : "pessoas autorizadas"}`} atraso={0.02}>
          <Ponto tom="ok">{liberados} {liberados === 1 ? "liberado" : "liberados"}</Ponto>
          <Ponto tom="atencao">
            {desconhecidos} {desconhecidos === 1 ? "não reconhecido" : "não reconhecidos"}
          </Ponto>
          <Ponto tom="ruim">{negados} {negados === 1 ? "negado" : "negados"}</Ponto>
        </Metrica>

        <Metrica titulo="Pessoas" valor={ativos} legenda={`autorizadas · ${capturas} capturas no total`} atraso={0.06}>
          {membros.length ? (
            <AvatarGroup members={membros} max={4} size="sm" label="Pessoas autorizadas" className="mr-auto" />
          ) : (
            <span>nenhum cadastro ainda</span>
          )}
          <button type="button" onClick={() => (location.hash = "#/pessoas")} className="ml-auto inline-flex items-center gap-1 text-foreground hover:underline">
            ver cadastros
            <ArrowRight className="size-3" />
          </button>
        </Metrica>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.35 }}>
          <Card className="flex h-full min-h-[158px] flex-col gap-2.5 border-transparent bg-[#16150f] py-4.5 text-[#f4f1e9]">
            <CardHeader className="flex items-center gap-2.5 px-4.5">
              <span className="grid size-8 place-items-center rounded-[9px] bg-white/10 text-[#f0a92a]">
                <ScanFace className="size-4" strokeWidth={1.7} />
              </span>
              <CardTitle className="text-[13.5px] font-semibold text-[#f4f1e9]">Portaria</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col px-4.5">
              <span className="flex items-center gap-1.5 text-[11.5px] text-[#9d968a]">
                <i className="size-1.5 rounded-full bg-[#8e877b]" />
                câmera 1 · prévia desligada
              </span>
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                <div className="grid min-w-0 gap-0.5">
                  <span className="truncate text-[17px] font-semibold tracking-[-0.02em]">
                    {eventos[0]?.nome ?? "sem leituras"}
                  </span>
                  <span className="num text-[11px] text-[#9d968a]">
                    {eventos[0] ? `última às ${horaCurta(eventos[0].quando)}` : "aguardando"}
                  </span>
                </div>
                <Botao onClick={() => (location.hash = "#/verificar")} className="h-8 border-white bg-white px-3 text-[12.5px] font-semibold text-[#16150f] hover:bg-[#ece7db]">
                  Abrir
                </Botao>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14, duration: 0.35 }} className="sm:col-span-2 xl:col-span-2">
          <Card className="flex h-full min-h-[240px] flex-col bg-card">
            <CardHeader className="flex items-baseline justify-between px-4.5">
              <CardTitle className="text-[10.5px] font-medium tracking-[0.12em] uppercase text-muted-foreground">Últimos sete dias</CardTitle>
              <span className="num text-[11.5px] text-muted-foreground">{semanaTotal} leituras</span>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col px-4.5">
              <BarChart
                series={[
                  {
                    id: "leituras",
                    name: "Leituras",
                    color: "#2f8f5f",
                    values: semana.map((dia) => dia.total),
                  },
                ]}
                categories={semana.map((dia) => dia.rotulo)}
                label="Leituras por dia nos últimos sete dias"
                formatValue={(valor) => `${valor} ${valor === 1 ? "leitura" : "leituras"}`}
                formatTick={(valor) => String(valor)}
                className="flex-1"
              >
                <BarChartPlot height={telaGrande ? 356 : 220} />
                <BarChartTooltip />
              </BarChart>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.35 }} className="sm:col-span-2 xl:col-span-1">
          <Card className="h-full bg-card">
            <CardHeader className="flex items-center justify-between px-4.5">
              <CardTitle className="text-[13.5px] font-semibold">Últimas leituras</CardTitle>
              {eventos.length ? (
                <button type="button" onClick={() => (location.hash = "#/registros")} className="text-[11.5px] text-muted-foreground hover:text-foreground">
                  ver todas
                </button>
              ) : null}
            </CardHeader>
            <CardContent className="px-4.5">
              {eventos.length ? (
                <div className="overflow-hidden">
                  <Timeline
                    events={eventosTimeline}
                    height={340}
                    itemWidth={230}
                    years={false}
                    ruler={false}
                    aria-label="Últimas leituras"
                    formatDate={(data) =>
                      new Date(data).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "")
                    }
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Users className="size-6 text-muted-foreground/60" strokeWidth={1.4} />
                  <strong className="text-[13px] font-medium">Nenhuma leitura ainda</strong>
                  <span className="text-[12px] text-muted-foreground">Abra a verificação para a primeira passagem.</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
    </PullToRefresh>
  );
}
