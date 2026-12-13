package ir.dong.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        wipeStaleWebViewStorage(this);
        registerPlugin(TapsellPlugin.class);
        registerPlugin(DongNotifyPlugin.class);
        registerPlugin(SystemBarsPlugin.class);
        super.onCreate(savedInstanceState);
        AdSkipGuard.install(getApplication()); // full-screen ads become skippable after 15 s
    }

    /**
     * APK update ⇒ drop the WebView's service-worker + HTTP caches so the web shell bundled in THIS
     * APK is what actually runs. A service worker installed by a previous version keeps serving the
     * old UI (with the old server URL) and the app would look "offline" forever. Runs before the
     * bridge creates the WebView, so nothing is mid-use.
     */
    private static void wipeStaleWebViewStorage(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences("dong_shell", Context.MODE_PRIVATE);
            int code = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionCode;
            if (sp.getInt("versionCode", -1) == code) return;
            File dir = new File(ctx.getApplicationInfo().dataDir, "app_webview");
            deleteTree(new File(dir, "Service Worker"));
            deleteTree(new File(dir, "Cache"));
            deleteTree(new File(dir, "Code Cache"));
            sp.edit().putInt("versionCode", code).apply();
        } catch (Exception ignored) {
        }
    }

    private static void deleteTree(File f) {
        File[] children = f.listFiles();
        if (children != null) for (File c : children) deleteTree(c);
        if (f.exists()) f.delete(); // best effort
    }
}
