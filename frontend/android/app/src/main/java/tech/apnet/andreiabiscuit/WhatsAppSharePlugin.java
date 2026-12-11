package tech.apnet.andreiabiscuit;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Salva um PDF (base64) no cache e abre o WhatsApp direto na conversa do
 * telefone informado, com o arquivo anexado. Se houver WhatsApp e WhatsApp
 * Business instalados, pergunta qual usar. Sem WhatsApp, abre o
 * compartilhamento padrão do Android.
 */
@CapacitorPlugin(name = "WhatsAppShare")
public class WhatsAppSharePlugin extends Plugin {

    private static final String[] PACOTES = { "com.whatsapp.w4b", "com.whatsapp" };

    @PluginMethod
    public void sharePdf(PluginCall call) {
        String base64 = call.getString("base64");
        String fileName = call.getString("fileName", "orcamento.pdf");
        String phone = call.getString("phone");
        String text = call.getString("text", "");

        if (base64 == null || base64.isEmpty()) {
            call.reject("PDF vazio");
            return;
        }

        try {
            Context ctx = getContext();
            File dir = new File(ctx.getCacheDir(), "orcamentos");
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("Não foi possível criar a pasta temporária");
                return;
            }
            File file = new File(dir, fileName.replaceAll("[\\\\/:*?\"<>|]", "_"));
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
            }

            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", file);

            List<Intent> intents = new ArrayList<>();
            for (String pkg : PACOTES) {
                if (instalado(ctx, pkg)) {
                    Intent i = criarIntent(uri, text, phone);
                    i.setPackage(pkg);
                    intents.add(i);
                }
            }

            Intent alvo;
            if (intents.isEmpty()) {
                alvo = Intent.createChooser(criarIntent(uri, text, null), "Enviar orçamento");
            } else if (intents.size() == 1) {
                alvo = intents.get(0);
            } else {
                alvo = Intent.createChooser(intents.get(0), "Enviar orçamento");
                alvo.putExtra(Intent.EXTRA_INITIAL_INTENTS, intents.subList(1, intents.size()).toArray(new Intent[0]));
            }
            alvo.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(alvo);
            call.resolve();
        } catch (Exception e) {
            call.reject("Falha ao compartilhar: " + e.getMessage(), e);
        }
    }

    private Intent criarIntent(Uri uri, String text, String phone) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("application/pdf");
        i.putExtra(Intent.EXTRA_STREAM, uri);
        if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
        if (phone != null && !phone.isEmpty()) i.putExtra("jid", phone + "@s.whatsapp.net");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return i;
    }

    private boolean instalado(Context ctx, String pkg) {
        try {
            ctx.getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }
}
