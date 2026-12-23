import { useEffect, useState } from 'react';
import api from '../services/api';

interface Props {
  src: string;
  onClose: () => void;
  /** Caminho da API que devolve a foto original, ex: /produtos/imagens/12/original */
  originalUrl?: string;
}

/** Mostra a versão leve na hora e troca pela original quando ela chega. */
export default function Lightbox({ src, onClose, originalUrl }: Props) {
  const [imagem, setImagem] = useState(src);
  const [carregando, setCarregando] = useState(!!originalUrl);

  useEffect(() => {
    setImagem(src);
    if (!originalUrl) { setCarregando(false); return; }
    let ativo = true;
    setCarregando(true);
    api.get(originalUrl)
      .then((r) => { if (ativo && r.data?.imagem_base64) setImagem(r.data.imagem_base64); })
      .catch(() => { /* mantém a versão leve */ })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [src, originalUrl]);

  return (
    <div
      className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 text-white text-3xl leading-none w-10 h-10 flex items-center justify-center"
        onClick={onClose}
      >
        ×
      </button>
      <img
        src={imagem}
        alt=""
        className="max-w-full max-h-full object-contain rounded-lg"
        onClick={(e) => e.stopPropagation()}
      />
      {carregando && (
        <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 text-xs bg-black/50 px-3 py-1 rounded-full">
          Carregando original...
        </span>
      )}
    </div>
  );
}
