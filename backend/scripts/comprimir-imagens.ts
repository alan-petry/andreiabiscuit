/**
 * Gera a versão leve das fotos já gravadas (produto_imagens e item_imagens).
 * Mesmo padrão do upload no app: máx. 1280px no maior lado, JPEG qualidade 80.
 * Não apaga nada: a foto atual vai para original_base64 e a leve para imagem_base64.
 * Requer a migration da coluna original_base64 (npm run migrate).
 *
 * Uso (na pasta backend, com o .env apontando para o banco desejado):
 *   npx tsx scripts/comprimir-imagens.ts            -> só simula e mostra o ganho
 *   npx tsx scripts/comprimir-imagens.ts --aplicar  -> grava no banco
 */
import sharp from 'sharp';
import { pool } from '../src/db/connection';

const LADO_MAX = 1280;
const QUALIDADE = 80;
const TAMANHO_MIN = 300 * 1024; // abaixo disso a foto já está leve: ignora
const APLICAR = process.argv.includes('--aplicar');

const TABELAS = ['produto_imagens', 'item_imagens'] as const;

function kb(n: number) {
  return `${Math.round(n / 1024)} KB`;
}

async function comprimir(dataUrl: string): Promise<string | null> {
  const m = /^data:image\/[\w.+-]+;base64,(.+)$/s.exec(dataUrl);
  if (!m) return null;
  const saida = await sharp(Buffer.from(m[1], 'base64'))
    .rotate() // respeita a orientação EXIF da câmera
    .resize(LADO_MAX, LADO_MAX, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: QUALIDADE, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${saida.toString('base64')}`;
}

async function processarTabela(tabela: (typeof TABELAS)[number]) {
  const [ids] = await pool.query<any[]>(
    `SELECT id FROM ${tabela} WHERE original_base64 IS NULL AND LENGTH(imagem_base64) > ? ORDER BY id`,
    [TAMANHO_MIN],
  );
  let antes = 0;
  let depois = 0;
  let alteradas = 0;
  let falhas = 0;

  for (const { id } of ids) {
    const [rows] = await pool.query<any[]>(`SELECT imagem_base64 FROM ${tabela} WHERE id = ?`, [id]);
    const original: string = rows[0]?.imagem_base64 ?? '';
    try {
      const nova = await comprimir(original);
      if (!nova || nova.length >= original.length) continue;
      antes += original.length;
      depois += nova.length;
      alteradas++;
      console.log(`  ${tabela} #${id}: ${kb(original.length)} -> ${kb(nova.length)}`);
      if (APLICAR) {
        await pool.query(
          `UPDATE ${tabela} SET original_base64 = imagem_base64, imagem_base64 = ?
            WHERE id = ? AND original_base64 IS NULL`,
          [nova, id],
        );
      }
    } catch (err) {
      falhas++;
      console.warn(`  ${tabela} #${id}: falhou (${(err as Error).message}) — mantida como está`);
    }
  }

  console.log(
    `${tabela}: ${ids.length} grandes, ${alteradas} comprimidas, ${falhas} falhas, ` +
      `${kb(antes)} -> ${kb(depois)}\n`,
  );
}

async function main() {
  console.log(APLICAR ? 'Modo: APLICAR (grava no banco)\n' : 'Modo: simulação (nada é gravado; use --aplicar)\n');
  for (const t of TABELAS) await processarTabela(t);
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
