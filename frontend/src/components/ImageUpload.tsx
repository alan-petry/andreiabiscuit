import { useRef, useState } from 'react';
import Lightbox from './Lightbox';
import { Foto, lerFoto } from '../utils/imagem';

interface Props {
  fotos: Foto[];
  onChange: (fotos: Foto[]) => void;
  maxImagens?: number;
  /** Base da API para a original de uma foto gravada, ex: /produtos/imagens */
  originalBase: string;
}

export default function ImageUpload({ fotos, onChange, maxImagens = 3, originalBase }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [ampliada, setAmpliada] = useState<Foto | null>(null);

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const disponivel = maxImagens - fotos.length;
    const selecionados = Array.from(files).slice(0, disponivel);
    Promise.all(selecionados.map(lerFoto)).then((novas) => onChange([...fotos, ...novas]));
  }

  function remover(e: React.MouseEvent, idx: number) {
    e.stopPropagation();
    onChange(fotos.filter((_, i) => i !== idx));
  }

  return (
    <>
      {ampliada && (
        <Lightbox
          src={ampliada.original ?? ampliada.src}
          originalUrl={ampliada.id ? `${originalBase}/${ampliada.id}/original` : undefined}
          onClose={() => setAmpliada(null)}
        />
      )}

      <div className="space-y-2">
        <div className="flex gap-2 flex-wrap">
          {fotos.map((foto, idx) => (
            <div key={foto.id ?? `nova-${idx}`} className="relative w-24 h-24">
              <img
                src={foto.src}
                alt=""
                className="w-24 h-24 object-cover rounded-lg border border-gray-200 cursor-zoom-in active:opacity-80"
                onClick={() => setAmpliada(foto)}
              />
              <button
                type="button"
                onClick={(e) => remover(e, idx)}
                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center"
              >
                ×
              </button>
            </div>
          ))}
          {fotos.length < maxImagens && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-rose-400 hover:text-rose-400 transition-colors"
            >
              <span className="text-2xl">+</span>
              <span className="text-xs">Foto</span>
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
        />
        <p className="text-xs text-gray-400">{fotos.length}/{maxImagens} fotos</p>
      </div>
    </>
  );
}
