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

export async function lerImagemComprimida(file: File): Promise<string> {
  return comprimirImagem(await lerArquivo(file));
}
