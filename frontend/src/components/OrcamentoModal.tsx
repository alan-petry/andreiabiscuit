import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { OrcamentoItem } from '../utils/orcamento';
import { enviarPdf, telefoneWhatsApp } from '../plugins/whatsappShare';

interface Props {
  clienteNome: string;
  clienteTelefone?: string | null;
  itens: OrcamentoItem[];
  onClose: () => void;
}

const carregarModulo = () => import('../utils/orcamento');
const formatarMoeda = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ehCelular = Capacitor.isNativePlatform() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export default function OrcamentoModal({ clienteNome, clienteTelefone, itens, onClose }: Props) {
  const primeiroNome = clienteNome.split(' ')[0];
  const [titulo, setTitulo] = useState(`ORÇAMENTO - ${clienteNome}`);
  const [mensagem, setMensagem] = useState(`Olá ${primeiroNome}! Segue o orçamento solicitado. Qualquer dúvida estou à disposição. 😊`);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const telefone = telefoneWhatsApp(clienteTelefone);
  const total = itens.reduce((s, i) => s + i.valor, 0);

  useEffect(() => { carregarModulo().then((m) => m.carregarLogo()).catch(() => {}); }, []);

  async function gerar(enviar: boolean) {
    setGerando(true);
    setErro(null);
    try {
      const { gerarOrcamentoPdf, nomeArquivoOrcamento } = await carregarModulo();
      const doc = await gerarOrcamentoPdf({ titulo, itens });
      const nome = nomeArquivoOrcamento(clienteNome);
      if (enviar) {
        await enviarPdf(doc.output('blob'), nome, telefone, mensagem);
      } else {
        doc.save(nome);
      }
      onClose();
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível gerar o orçamento');
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Gerar orçamento</h2>
          <button type="button" onClick={onClose} className="text-gray-400 text-2xl leading-none min-h-[44px] px-2">×</button>
        </div>

        <div>
          <label className="label">Título</label>
          <input className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>

        <div className="rounded-xl bg-gray-50 p-3 text-sm space-y-1">
          {itens.map((i, idx) => (
            <div key={idx} className="flex justify-between gap-3">
              <span className="text-gray-700 truncate">{i.quantidade} {i.descricao}</span>
              <span className="whitespace-nowrap">R$ {formatarMoeda(i.valor)}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold pt-1 border-t border-gray-200">
            <span>Total</span>
            <span>R$ {formatarMoeda(total)}</span>
          </div>
        </div>

        {ehCelular && (
          <div>
            <label className="label">Mensagem do WhatsApp</label>
            <textarea className="input min-h-[70px] resize-none" value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
            {!telefone && (
              <p className="text-xs text-orange-600 mt-1">Cliente sem telefone válido no cadastro — será preciso escolher o contato no WhatsApp.</p>
            )}
          </div>
        )}

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <div className="flex flex-col gap-2">
          {ehCelular && (
            <button type="button" disabled={gerando} onClick={() => gerar(true)} className="btn w-full bg-green-600 hover:bg-green-700 text-white text-base">
              {gerando ? 'Gerando...' : 'Enviar pelo WhatsApp'}
            </button>
          )}
          {/* No app nativo o download do WebView não funciona: o envio já cobre salvar/compartilhar */}
          {!Capacitor.isNativePlatform() && (
            <button type="button" disabled={gerando} onClick={() => gerar(false)} className={`w-full text-base ${ehCelular ? 'btn-secondary' : 'btn-primary'}`}>
              {gerando && !ehCelular ? 'Gerando...' : 'Baixar PDF'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
