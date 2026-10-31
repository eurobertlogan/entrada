import type { Ajustes, Evento, Pessoa } from "./tipos.js";
import { AJUSTES_INICIAIS } from "./tipos.js";

/**
 * Tudo mora no IndexedDB do navegador. Não existe servidor, não existe conta,
 * e apagar o site apaga os dados junto, que é o comportamento correto para
 * biometria.
 */

const BANCO = "entrada";
const VERSAO = 1;

let conexao: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  if (conexao) return conexao;
  conexao = new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO, VERSAO);
    pedido.onupgradeneeded = () => {
      const banco = pedido.result;
      if (!banco.objectStoreNames.contains("pessoas")) banco.createObjectStore("pessoas", { keyPath: "id" });
      if (!banco.objectStoreNames.contains("eventos")) {
        const eventos = banco.createObjectStore("eventos", { keyPath: "id" });
        eventos.createIndex("quando", "quando");
      }
      if (!banco.objectStoreNames.contains("ajustes")) banco.createObjectStore("ajustes", { keyPath: "chave" });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
  });
  return conexao;
}

function pedir<T>(loja: string, modo: IDBTransactionMode, acao: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then(
    (banco) =>
      new Promise<T>((resolver, rejeitar) => {
        const transacao = banco.transaction(loja, modo);
        const requisicao = acao(transacao.objectStore(loja));
        requisicao.onsuccess = () => resolver(requisicao.result);
        requisicao.onerror = () => rejeitar(requisicao.error);
      }),
  );
}

export async function listarPessoas(): Promise<Pessoa[]> {
  const lista = await pedir<Pessoa[]>("pessoas", "readonly", (store) => store.getAll());
  return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function salvarPessoa(pessoa: Pessoa): Promise<IDBValidKey> {
  return pedir("pessoas", "readwrite", (store) => store.put(pessoa));
}

export function removerPessoa(id: string): Promise<undefined> {
  return pedir("pessoas", "readwrite", (store) => store.delete(id));
}

export async function listarEventos(limite = 200): Promise<Evento[]> {
  const lista = await pedir<Evento[]>("eventos", "readonly", (store) => store.getAll());
  return lista.sort((a, b) => b.quando.localeCompare(a.quando)).slice(0, limite);
}

export function registrarEvento(evento: Evento): Promise<IDBValidKey> {
  return pedir("eventos", "readwrite", (store) => store.put(evento));
}

export function removerEventosAntes(de: Date): Promise<number> {
  return abrir().then(
    (banco) =>
      new Promise<number>((resolver, rejeitar) => {
        const transacao = banco.transaction("eventos", "readwrite");
        const loja = transacao.objectStore("eventos");
        let apagados = 0;
        const cursor = loja.openCursor();
        cursor.onsuccess = () => {
          const atual = cursor.result;
          if (!atual) return;
          const evento = atual.value as Evento;
          if (new Date(evento.quando) < de) {
            atual.delete();
            apagados += 1;
          }
          atual.continue();
        };
        transacao.oncomplete = () => resolver(apagados);
        transacao.onerror = () => rejeitar(transacao.error);
      }),
  );
}

export async function lerAjustes(): Promise<Ajustes> {
  const registro = await pedir<{ chave: string; valor: Ajustes } | undefined>("ajustes", "readonly", (store) =>
    store.get("atual"),
  );
  return registro?.valor ?? { ...AJUSTES_INICIAIS };
}

export function salvarAjustes(ajustes: Ajustes): Promise<IDBValidKey> {
  return pedir("ajustes", "readwrite", (store) => store.put({ chave: "atual", valor: ajustes }));
}

/** Apaga pessoas, eventos e ajustes. Usado no botão de apagar tudo. */
export function apagarTudo(): Promise<void> {
  return abrir().then(
    (banco) =>
      new Promise<void>((resolver, rejeitar) => {
        const transacao = banco.transaction(["pessoas", "eventos", "ajustes"], "readwrite");
        transacao.objectStore("pessoas").clear();
        transacao.objectStore("eventos").clear();
        transacao.objectStore("ajustes").clear();
        transacao.oncomplete = () => resolver();
        transacao.onerror = () => rejeitar(transacao.error);
      }),
  );
}

export function exportar(pessoas: Pessoa[], eventos: Evento[], ajustes: Ajustes): string {
  return JSON.stringify(
    { formato: "entrada/1", exportadoEm: new Date().toISOString(), ajustes, pessoas, eventos },
    null,
    2,
  );
}
