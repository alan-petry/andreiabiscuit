import { Response } from 'express';
import { pool } from './connection';

type Tabela = 'produto_imagens' | 'item_imagens';
const DONO: Record<Tabela, string> = { produto_imagens: 'produto_id', item_imagens: 'item_pedido_id' };

/**
 * Grava as fotos de um produto/item na ordem recebida.
 * - { id } mantém uma foto já gravada (sem reenviar a imagem)
 * - { imagem_base64, original_base64? } insere uma foto nova
 * Fotos gravadas que não vierem na lista são apagadas.
 */
export async function sincronizarImagens(conn: any, tabela: Tabela, donoId: number, imagens: any[], max: number) {
  const fk = DONO[tabela];
  const [existentes] = await conn.execute(`SELECT id FROM ${tabela} WHERE ${fk} = ?`, [donoId]);
  const idsExistentes = new Set<number>(existentes.map((e: any) => e.id));

  const lista = imagens.slice(0, max);
  const idsMantidos = new Set<number>(lista.map((i) => Number(i?.id)).filter((id) => idsExistentes.has(id)));
  const idsRemover = [...idsExistentes].filter((id) => !idsMantidos.has(id));
  if (idsRemover.length) {
    await conn.execute(`DELETE FROM ${tabela} WHERE id IN (${idsRemover.map(() => '?').join(',')})`, idsRemover);
  }

  for (let ordem = 0; ordem < lista.length; ordem++) {
    const img = lista[ordem];
    const id = Number(img?.id);
    if (idsMantidos.has(id)) {
      await conn.execute(`UPDATE ${tabela} SET ordem = ? WHERE id = ?`, [ordem, id]);
      continue;
    }
    const exibicao = typeof img === 'string' ? img : img?.imagem_base64;
    if (!exibicao) continue;
    await conn.execute(
      `INSERT INTO ${tabela} (${fk}, imagem_base64, original_base64, ordem) VALUES (?, ?, ?, ?)`,
      [donoId, exibicao, img?.original_base64 || null, ordem],
    );
  }
}

/** Responde com a foto original (ou a de exibição, se não houver original guardada). */
export async function enviarOriginal(res: Response, tabela: Tabela, id: string, filtroExtra = '') {
  const [rows] = await pool.query<any[]>(
    `SELECT COALESCE(t.original_base64, t.imagem_base64) AS imagem FROM ${tabela} t ${filtroExtra} WHERE t.id = ?`,
    [id],
  );
  if (!rows[0]) { res.status(404).json({ error: 'Imagem não encontrada' }); return; }
  res.json({ imagem_base64: rows[0].imagem });
}
