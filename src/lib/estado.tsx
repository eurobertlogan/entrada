import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as db from "@/lib/db";
import { AJUSTES_INICIAIS, type Ajustes, type Evento, type Pessoa } from "@/lib/tipos";

interface Loja {
  pessoas: Pessoa[];
  eventos: Evento[];
  ajustes: Ajustes;
  carregando: boolean;
  recarregar: () => Promise<void>;
  salvarPessoa: (pessoa: Pessoa) => Promise<void>;
  removerPessoa: (id: string) => Promise<void>;
  registrar: (evento: Evento) => Promise<void>;
  salvarAjustes: (ajustes: Ajustes) => Promise<void>;
  apagarTudo: () => Promise<void>;
}

const Contexto = createContext<Loja | null>(null);

export function ProvedorLoja({ children }: { children: ReactNode }) {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [ajustes, setAjustes] = useState<Ajustes>(AJUSTES_INICIAIS);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    const [listaPessoas, listaEventos, configuracao] = await Promise.all([
      db.listarPessoas(),
      db.listarEventos(300),
      db.lerAjustes(),
    ]);
    setPessoas(listaPessoas);
    setEventos(listaEventos);
    setAjustes(configuracao);
    setCarregando(false);
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const salvarPessoa = useCallback(
    async (pessoa: Pessoa) => {
      await db.salvarPessoa(pessoa);
      await recarregar();
    },
    [recarregar],
  );

  const removerPessoa = useCallback(
    async (id: string) => {
      await db.removerPessoa(id);
      await recarregar();
    },
    [recarregar],
  );

  const registrar = useCallback(
    async (evento: Evento) => {
      await db.registrarEvento(evento);
      await recarregar();
    },
    [recarregar],
  );

  const salvarAjustes = useCallback(
    async (configuracao: Ajustes) => {
      await db.salvarAjustes(configuracao);
      setAjustes(configuracao);
    },
    [],
  );

  const apagarTudo = useCallback(async () => {
    await db.apagarTudo();
    await recarregar();
  }, [recarregar]);

  const valor = useMemo<Loja>(
    () => ({
      pessoas,
      eventos,
      ajustes,
      carregando,
      recarregar,
      salvarPessoa,
      removerPessoa,
      registrar,
      salvarAjustes,
      apagarTudo,
    }),
    [pessoas, eventos, ajustes, carregando, recarregar, salvarPessoa, removerPessoa, registrar, salvarAjustes, apagarTudo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useLoja(): Loja {
  const loja = useContext(Contexto);
  if (!loja) throw new Error("useLoja precisa do ProvedorLoja");
  return loja;
}
