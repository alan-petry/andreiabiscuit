import { Capacitor, registerPlugin } from '@capacitor/core';

interface WhatsAppSharePlugin {
  sharePdf(opts: { base64: string; fileName: string; phone?: string; text?: string }): Promise<void>;
}

const WhatsAppShare = registerPlugin<WhatsAppSharePlugin>('WhatsAppShare');

/** Converte o telefone do cadastro para o formato internacional (somente dígitos, com 55). */
export function telefoneWhatsApp(telefone?: string | null): string | undefined {
  const digitos = (telefone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) return digitos;
  return undefined;
}

function isMobile() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function baixar(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function blobParaBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export type ResultadoEnvio = 'whatsapp' | 'compartilhado' | 'baixado';

/**
 * Envia o PDF ao cliente:
 * - App Android: abre o WhatsApp direto na conversa do cliente com o PDF anexado.
 * - Navegador no celular: abre o compartilhamento do sistema (escolher WhatsApp).
 * - Desktop: apenas baixa o PDF.
 */
export async function enviarPdf(blob: Blob, fileName: string, telefone: string | undefined, texto: string): Promise<ResultadoEnvio> {
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('WhatsAppShare')) {
    await WhatsAppShare.sharePdf({ base64: await blobParaBase64(blob), fileName, phone: telefone, text: texto });
    return 'whatsapp';
  }

  if (isMobile()) {
    const file = new File([blob], fileName, { type: 'application/pdf' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: texto });
        return 'compartilhado';
      } catch (e: any) {
        if (e?.name === 'AbortError') return 'compartilhado';
      }
    }
    // Sem suporte a compartilhar arquivo: baixa o PDF e abre a conversa no WhatsApp
    baixar(blob, fileName);
    const destino = telefone ? `https://wa.me/${telefone}` : 'https://wa.me/';
    window.open(`${destino}?text=${encodeURIComponent(texto)}`, '_blank');
    return 'baixado';
  }

  baixar(blob, fileName);
  return 'baixado';
}
