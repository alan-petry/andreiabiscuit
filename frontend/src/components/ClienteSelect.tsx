import { useEffect, useRef, useState } from 'react';
import { contemBusca } from '../utils/busca';

interface Cliente {
  id: number;
  nome: string;
  telefone?: string | null;
}

interface Props {
  id?: string;
  clientes: Cliente[];
  value: string;
  onChange: (id: string) => void;
}

export default function ClienteSelect({ id = 'cliente', clientes, value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [ativo, setAtivo] = useState(0);

  const nomeSelecionado = clientes.find((c) => String(c.id) === value)?.nome || '';
  const filtrados = clientes.filter((c) => contemBusca(c.nome, busca));

  useEffect(() => {
    if (aberto) listaRef.current?.children[ativo]?.scrollIntoView({ block: 'nearest' });
  }, [aberto, ativo]);

  function abrir() {
    if (aberto) return;
    setBusca('');
    setAtivo(0);
    setAberto(true);
  }

  function selecionar(c: Cliente) {
    onChange(String(c.id));
    setAberto(false);
    inputRef.current?.blur();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      // não deixa o Enter enviar o formulário do pedido
      e.preventDefault();
      if (aberto && filtrados[ativo]) selecionar(filtrados[ativo]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!aberto) abrir();
      else setAtivo((i) => Math.max(0, Math.min(i + 1, filtrados.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Escape') {
      setAberto(false);
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        className="input"
        role="combobox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={aberto && filtrados[ativo] ? `${id}-${filtrados[ativo].id}` : undefined}
        autoComplete="off"
        placeholder={nomeSelecionado || 'Digite parte do nome...'}
        value={aberto ? busca : nomeSelecionado}
        onFocus={abrir}
        onClick={abrir}
        onBlur={() => setAberto(false)}
        onChange={(e) => { setBusca(e.target.value); setAtivo(0); setAberto(true); }}
        onKeyDown={handleKeyDown}
        required
      />
      {aberto && (
        <ul
          ref={listaRef}
          id={`${id}-lista`}
          role="listbox"
          // mantém o foco no campo para o clique na opção não fechar a lista antes
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-gray-300 rounded-lg shadow-lg"
        >
          {filtrados.length === 0 && <li className="px-3 py-3 text-sm text-gray-400">Nenhum cliente encontrado</li>}
          {filtrados.map((c, i) => (
            <li
              key={c.id}
              id={`${id}-${c.id}`}
              role="option"
              aria-selected={String(c.id) === value}
              onClick={() => selecionar(c)}
              className={`px-3 py-2.5 min-h-[44px] cursor-pointer hover:bg-rose-50 ${i === ativo ? 'bg-rose-50' : ''} ${String(c.id) === value ? 'font-semibold text-rose-700' : ''}`}
            >
              {c.nome}
              {c.telefone && <span className="block text-xs font-normal text-gray-500">{c.telefone}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
