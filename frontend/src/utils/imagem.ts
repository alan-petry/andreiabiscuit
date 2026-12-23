const LADO_MAX = 1280;
const QUALIDADE = 0.8;

/** Reduz a imagem para no máximo 1280px no maior lado e converte para JPEG. */
export function comprimirImagem(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(src); return; }
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const comprimida = canvas.toDataURL('image/jpeg', QUALIDADE);
      resolve(comprimida.length < src.length ? comprimida : src);
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

function lerArquivo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Foto no formulário. `src` é sempre a versão leve (exibição).
 * Já gravada: tem `id` (a original fica no servidor).
 * Recém-escolhida: tem `original` (enviada junto ao salvar).
 */
export interface Foto {
  id?: number;
  src: string;
  original?: string;
}

export async function lerFoto(file: File): Promise<Foto> {
  const original = await lerArquivo(file);
  const src = await comprimirImagem(original);
  return { src, original: src === original ? undefined : original };
}

export function fotosDoServidor(imagens: any[] | undefined): Foto[] {
  return (imagens || []).map((img) => ({ id: img.id, src: img.imagem_base64 }));
}

export function fotosParaEnvio(fotos: Foto[]) {
  return fotos.map((f, ordem) =>
    f.id ? { id: f.id, ordem } : { imagem_base64: f.src, original_base64: f.original ?? null, ordem },
  );
}
