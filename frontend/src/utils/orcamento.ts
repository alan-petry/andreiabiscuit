import { jsPDF } from 'jspdf';
import logoUrl from '../assets/logo-orcamento.jpg';

export interface OrcamentoItem {
  quantidade: number;
  descricao: string;
  valor: number;
}

export interface OrcamentoDados {
  titulo: string;
  itens: OrcamentoItem[];
  data?: Date;
}

const CIDADE = 'Coqueiros do Sul';
const CHAVE_PIX = '(54) 98119-7803';
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function formatarMoeda(v: number) {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

let logoCache: Promise<string> | null = null;

/** Carrega o logo como dataURL (pode ser chamado antecipadamente para pré-carregar). */
export function carregarLogo(): Promise<string> {
  if (!logoCache) {
    logoCache = fetch(logoUrl)
      .then((r) => r.blob())
      .then((blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      }))
      .catch((e) => { logoCache = null; throw e; });
  }
  return logoCache;
}

/** Gera o PDF do orçamento no layout padrão (A4, medidas em pt). */
export async function gerarOrcamentoPdf(dados: OrcamentoDados): Promise<jsPDF> {
  const logo = await carregarLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageH = doc.internal.pageSize.getHeight();

  const X_TITULO = 85;
  const X_BULLET = 104;
  const X_TEXTO = 122;
  const X_DIREITA = 513;
  const LINHA = 16.5;

  // Logo (Andreia Biscuit + WhatsApp)
  doc.addImage(logo, 'JPEG', 299, 85, 211.5, 144.7);

  let y = 361;

  // Título
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const tituloLinhas = doc.splitTextToSize(dados.titulo, X_DIREITA - X_TITULO);
  doc.text(tituloLinhas, X_TITULO, y);
  y += tituloLinhas.length * LINHA + 8;

  // Itens
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setLineWidth(0.6);
  for (const item of dados.itens) {
    const valorTxt = `R$ ${formatarMoeda(item.valor)}`;
    const valorW = doc.getTextWidth(valorTxt);
    const larguraMax = X_DIREITA - valorW - X_TEXTO - 30;
    const texto = `${item.quantidade} ${item.descricao}`.replace(/\s+/g, ' ').trim();
    const linhas: string[] = doc.splitTextToSize(texto, larguraMax);

    if (y + linhas.length * LINHA > pageH - 60) {
      doc.addPage();
      y = 70;
    }

    doc.circle(X_BULLET + 2, y - 3.5, 2, 'F');
    linhas.forEach((l, i) => doc.text(l, X_TEXTO, y + i * LINHA));
    const yUltima = y + (linhas.length - 1) * LINHA;
    const fimTexto = X_TEXTO + doc.getTextWidth(linhas[linhas.length - 1]) + 4;
    const inicioValor = X_DIREITA - valorW - 1;
    if (inicioValor > fimTexto) doc.line(fimTexto, yUltima + 1, inicioValor, yUltima + 1);
    doc.text(valorTxt, X_DIREITA, yUltima, { align: 'right' });
    y = yUltima + LINHA + 1;
  }

  // Total
  const total = dados.itens.reduce((s, i) => s + i.valor, 0);
  y += 40;
  if (y > pageH - 230) { doc.addPage(); y = 90; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TOTAL', 400, y);
  doc.text(`R$${formatarMoeda(total)}`, X_DIREITA - 2, y, { align: 'right' });

  // Cidade e data
  const d = dados.data ?? new Date();
  const dia = String(d.getDate()).padStart(2, '0');
  y += 94;
  doc.text(`${CIDADE},  ${dia} de ${MESES[d.getMonth()]} de ${d.getFullYear()}.`, 163, y);

  // Forma de pagamento
  y += 40;
  doc.text('FORMA DE PAGAMENTO', X_TEXTO, y);
  doc.text('SE FOR PIX', X_TEXTO, y + LINHA);
  doc.text(`CHAVE ${CHAVE_PIX}`, X_TEXTO, y + LINHA * 2);
  doc.setFont('helvetica', 'italic');
  doc.text('ENCAMINHAR COMPROVANTE APÓS PAGAMENTO EFETUADO', X_TEXTO, y + LINHA * 2 + 31);

  return doc;
}

export function nomeArquivoOrcamento(cliente: string) {
  const base = cliente
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `Orcamento_${base || 'cliente'}.pdf`;
}
