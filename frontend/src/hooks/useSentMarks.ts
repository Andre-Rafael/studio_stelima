import { useCallback, useState } from 'react';
import { todayISO } from '../utils/format';
import type { ISODate } from '../types';

type Marks = Record<string, ISODate>;

function read(key: string): Marks {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '{}');
    return v && typeof v === 'object' ? (v as Marks) : {};
  } catch {
    return {};
  }
}

/**
 * Marca o que já foi enviado pelo WhatsApp (lembrete, parabéns...), para a
 * lista mostrar o que falta. Fica só neste navegador: o app não sabe se a
 * mensagem foi de fato enviada, só que o link foi aberto.
 */
export function useSentMarks(namespace: string) {
  const key = `stelima:enviados:${namespace}`;
  const [marks, setMarks] = useState<Marks>(() => read(key));

  const markSent = useCallback(
    (id: string) => {
      const next = { ...read(key), [id]: todayISO() };
      // Guarda no máximo 500 marcas, descartando as mais antigas.
      const entries = Object.entries(next).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 500);
      const trimmed = Object.fromEntries(entries);
      try {
        localStorage.setItem(key, JSON.stringify(trimmed));
      } catch {
        // Sem localStorage (modo privado, cota cheia): a marca vale só nesta tela.
      }
      setMarks(trimmed);
    },
    [key]
  );

  return { sentOn: (id: string): ISODate | undefined => marks[id], markSent };
}
