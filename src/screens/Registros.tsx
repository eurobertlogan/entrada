import { Download, History, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/motion/avatar-group";
import { Card } from "@/components/motion/card";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger } from "@/components/motion/combobox";
import { Pagination } from "@/components/motion/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/motion/select";
import { Table, type TableColumn } from "@/components/motion/table";
import { Botao, Selo, TituloPagina, dataCurta, horaCurta, rotuloResultado, tomDoResultado } from "@/components/ui/base";
import { useLoja } from "@/lib/estado";
import type { Evento } from "@/lib/tipos";

const RESULTADOS = [
  { valor: "todos", rotulo: "Todos os resultados" },
  { valor: "liberado", rotulo: "Liberado" },
  { valor: "negado", rotulo: "Negado" },
  { valor: "desconhecido", rotulo: "Não reconhecido" },
];

const PERIODOS = [
  { valor: "1", rotulo: "Hoje" },
  { valor: "7", rotulo: "Últimos 7 dias" },
  { valor: "30", rotulo: "Últimos 30 dias" },
  { valor: "todos", rotulo: "Tudo" },
];

const POR_PAGINA = 12;

function dentroDoPeriodo(iso: string, periodo: string): boolean {
  if (periodo === "todos") return true;
  const quando = new Date(iso).getTime();
  if (periodo === "1") {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    return quando >= inicio.getTime();
  }
  return quando >= Date.now() - Number(periodo) * 86_400_000;
}

function paraCsv(eventos: Evento[]): string {
  const linhas = [["pessoa", "resultado", "distancia", "confianca", "origem", "quando"]];
  for (const evento of eventos) {
    linhas.push([
      evento.nome ?? "desconhecido",
      evento.resultado,
      evento.distancia === null ? "" : evento.distancia.toFixed(4),
      evento.confianca === null ? "" : evento.confianca.toFixed(4),
      evento.origem,
      evento.quando,
    ]);
  }
  return linhas.map((linha) => linha.map((campo) => `"${campo.replaceAll('"', '""')}"`).join(",")).join("\n");
}

export function Registros() {
  const { eventos, pessoas } = useLoja();
  const [pessoa, setPessoa] = useState("todas");
  const [resultado, setResultado] = useState("todos");
  const [periodo, setPeriodo] = useState("7");
  const [pagina, setPagina] = useState(1);

  const filtrados = useMemo(
    () =>
      eventos.filter((evento) => {
        const combinaPessoa = pessoa === "todas" || evento.nome === pessoa;
        const combinaResultado = resultado === "todos" || evento.resultado === resultado;
        return combinaPessoa && combinaResultado && dentroDoPeriodo(evento.quando, periodo);
      }),
    [eventos, pessoa, resultado, periodo],
  );

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const recorte = filtrados.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);

  const colunas = useMemo<TableColumn<Evento>[]>(
    () => [
      {
        key: "nome",
        header: "Pessoa",
        width: "30%",
        sortable: true,
        sortValue: (evento) => evento.nome ?? "zzz",
        cell: (evento) => {
          const dono = pessoas.find((item) => item.id === evento.pessoaId);
          return (
            <span className="flex items-center gap-2.5">
              {dono ? (
                <Avatar name={dono.nome} src={dono.foto ?? undefined} size="sm" />
              ) : (
                <span className="grid size-7 place-items-center rounded-full bg-secondary text-[11px] text-muted-foreground">?</span>
              )}
              <span className="truncate font-medium">{evento.nome ?? "Desconhecido"}</span>
            </span>
          );
        },
      },
      {
        key: "resultado",
        header: "Resultado",
        width: "140px",
        sortable: true,
        cell: (evento) => <Selo tom={tomDoResultado(evento.resultado)}>{rotuloResultado(evento.resultado)}</Selo>,
      },
      {
        key: "distancia",
        header: "Distância",
        width: "110px",
        align: "right",
        sortable: true,
        sortValue: (evento) => evento.distancia ?? 9,
        cell: (evento) => <span className="num text-muted-foreground">{evento.distancia === null ? "n/d" : evento.distancia.toFixed(3)}</span>,
      },
      {
        key: "confianca",
        header: "Confiança",
        width: "110px",
        align: "right",
        sortable: true,
        sortValue: (evento) => evento.confianca ?? -1,
        cell: (evento) => (
          <span className="num text-muted-foreground">{evento.confianca === null ? "n/d" : `${Math.round(evento.confianca * 100)}%`}</span>
        ),
      },
      {
        key: "origem",
        header: "Origem",
        width: "120px",
        cell: (evento) => <span className="text-muted-foreground">{evento.origem === "verificacao" ? "verificação" : evento.origem}</span>,
      },
      {
        key: "quando",
        header: "Quando",
        width: "150px",
        align: "right",
        sortable: true,
        sortValue: (evento) => new Date(evento.quando).getTime(),
        cell: (evento) => (
          <span className="num text-muted-foreground">
            {dataCurta(evento.quando)} {horaCurta(evento.quando)}
          </span>
        ),
      },
    ],
    [pessoas],
  );

  function exportar() {
    const url = URL.createObjectURL(new Blob([paraCsv(filtrados)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "registros-entrada.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <TituloPagina
        titulo="Registros"
        descricao="Histórico de liberações e negativas."
        acoes={
          <>
            <span className="num text-[11.5px] text-muted-foreground">{filtrados.length} registros</span>
            <Botao onClick={exportar}>
              <Download className="size-4" strokeWidth={1.7} />
              Exportar CSV
            </Botao>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="w-full max-w-[260px]">
          <Combobox
            value={pessoa}
            onValueChange={(valor) => {
              setPessoa(valor);
              setPagina(1);
            }}
          >
            <ComboboxTrigger>
              <Users className="size-4 text-muted-foreground" strokeWidth={1.7} />
              <span className="truncate">{pessoa === "todas" ? "Todas as pessoas" : pessoa}</span>
            </ComboboxTrigger>
            <ComboboxContent>
              <ComboboxInput placeholder="Buscar pessoa" aria-label="Buscar pessoa" />
              <ComboboxList>
                <ComboboxItem value="todas" textValue="Todas as pessoas">
                  Todas as pessoas
                </ComboboxItem>
                {pessoas.map((item) => (
                  <ComboboxItem key={item.id} value={item.nome} textValue={item.nome} keywords={[item.unidade]}>
                    {item.nome}
                  </ComboboxItem>
                ))}
                <ComboboxEmpty>Ninguém encontrado</ComboboxEmpty>
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        <div className="w-[190px]">
          <Select
            value={resultado}
            onValueChange={(valor) => {
              setResultado(valor);
              setPagina(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RESULTADOS.map((item) => (
                <SelectItem key={item.valor} value={item.valor}>
                  {item.rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-[180px]">
          <Select
            value={periodo}
            onValueChange={(valor) => {
              setPeriodo(valor);
              setPagina(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODOS.map((item) => (
                <SelectItem key={item.valor} value={item.valor}>
                  {item.rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="overflow-hidden bg-card [&_td[aria-hidden]]:w-0 [&_td[aria-hidden]]:p-0 [&_th:last-child:empty]:w-0 [&_th:last-child:empty]:p-0">
        <Table
          data={recorte}
          columns={colunas}
          getRowId={(evento) => evento.id}
          defaultSort={{ key: "quando", direction: "desc" }}
          resizable
          emptyState={
            <div className="grid place-items-center gap-2 px-6 py-16 text-center">
              <History className="size-6 text-muted-foreground/60" strokeWidth={1.4} />
              <strong className="text-[13px] font-medium">Nenhum registro no período</strong>
              <span className="text-[12px] text-muted-foreground">As decisões tomadas na verificação aparecem aqui.</span>
            </div>
          }
        />
      </Card>

      {totalPaginas > 1 ? (
        <div className="mt-4 flex justify-center">
          <Pagination totalPages={totalPaginas} page={paginaAtual} onPageChange={setPagina} aria-label="Páginas do histórico" />
        </div>
      ) : null}
    </div>
  );
}
