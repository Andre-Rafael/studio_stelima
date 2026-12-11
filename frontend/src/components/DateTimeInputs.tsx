import { useEffect, useRef, useState } from 'react';
import { CalendarIcon } from './Icons';
import type { ISODate, Time } from '../types';

/*
 * Campos de data e hora sempre no padrão brasileiro (dd/mm/aaaa e 24h),
 * independente do idioma do navegador. O valor trocado com o formulário
 * continua no formato da API: 'yyyy-MM-dd' e 'HH:mm'.
 */

const digits = (v: string) => v.replace(/\D/g, '');

function maskDate(v: string): string {
  const d = digits(v).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function maskTime(v: string): string {
  const d = digits(v).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}

/** 'dd/mm/aaaa' -> 'yyyy-MM-dd', ou null se incompleta ou inexistente (ex.: 31/02). */
function brToISO(br: string): ISODate | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  const valid =
    d.getFullYear() === Number(yyyy) && d.getMonth() === Number(mm) - 1 && d.getDate() === Number(dd);
  return valid ? `${yyyy}-${mm}-${dd}` : null;
}

function isoToBR(iso: ISODate | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

function validTime(t: string): Time | null {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? t : null;
}

interface DateInputProps {
  value: ISODate;
  onChange: (value: ISODate) => void;
  required?: boolean;
}

/** Data em dd/mm/aaaa, com botão de calendário. */
export function DateInputBR({ value, onChange, required }: DateInputProps) {
  const [text, setText] = useState(() => isoToBR(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  // Valor trocado por fora (abrir outro registro, calendário): reflete no texto.
  useEffect(() => {
    setText((current) => (brToISO(current) === value ? current : isoToBR(value)));
  }, [value]);

  const invalid = text !== '' && brToISO(text) === null;
  useEffect(() => {
    inputRef.current?.setCustomValidity(invalid ? 'Informe uma data válida (dd/mm/aaaa).' : '');
  }, [invalid]);

  function handleText(raw: string) {
    const masked = maskDate(raw);
    setText(masked);
    const iso = brToISO(masked);
    if (iso) onChange(iso);
    else if (masked === '') onChange('');
  }

  function openPicker() {
    const picker = pickerRef.current;
    if (!picker) return;
    try {
      picker.showPicker();
    } catch {
      picker.focus();
    }
  }

  return (
    <div className="date-br">
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => handleText(e.target.value)}
        placeholder="dd/mm/aaaa"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        aria-invalid={invalid || undefined}
      />
      <button type="button" className="date-br-btn" onClick={openPicker} aria-label="Abrir calendário" title="Abrir calendário">
        <CalendarIcon />
      </button>
      <input
        ref={pickerRef}
        type="date"
        className="date-br-picker"
        tabIndex={-1}
        aria-hidden
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
    </div>
  );
}

interface TimeInputProps {
  value: Time;
  onChange: (value: Time) => void;
  required?: boolean;
}

/** Hora em 24h (HH:mm). */
export function TimeInputBR({ value, onChange, required }: TimeInputProps) {
  const [text, setText] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setText((current) => (validTime(current) === value ? current : value));
  }, [value]);

  const invalid = text !== '' && validTime(text) === null;
  useEffect(() => {
    inputRef.current?.setCustomValidity(invalid ? 'Informe um horário válido (00:00 a 23:59).' : '');
  }, [invalid]);

  function handleText(raw: string) {
    const masked = maskTime(raw);
    setText(masked);
    const t = validTime(masked);
    if (t) onChange(t);
  }

  return (
    <input
      ref={inputRef}
      value={text}
      onChange={(e) => handleText(e.target.value)}
      placeholder="00:00"
      inputMode="numeric"
      autoComplete="off"
      maxLength={5}
      required={required}
      aria-invalid={invalid || undefined}
    />
  );
}
