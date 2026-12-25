package de.lauri.laujumusik;

import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.BridgeActivity;

import java.util.concurrent.TimeUnit;

public class MainActivity extends BridgeActivity {
    private static final String UNIQUE_WORK_NAME = "lauju_musik_song_check";
    private static final int REQ_NOTIF_PERM = 4041;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        SongCheckWorker.ensureChannels(this);
        scheduleBackgroundChecks();
        requestNotificationPermissionIfNeeded();
    }

    @Override
    public void onStart() {
        super.onStart();
        attachWebViewBridge();
    }

    private void attachWebViewBridge() {
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                WebSettings settings = webView.getSettings();
                settings.setMediaPlaybackRequiresUserGesture(false);
                webView.addJavascriptInterface(new LaujuNativeNotifyBridge(), "LaujuNativeNotify");
            }
        } catch (Exception ignored) {}
    }

    private void requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{android.Manifest.permission.POST_NOTIFICATIONS},
                        REQ_NOTIF_PERM
                );
            }
        }
    }

    private void scheduleBackgroundChecks() {
        try {
            Constraints constraints = new Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(
                    SongCheckWorker.class, 30, TimeUnit.MINUTES)
                    .setConstraints(constraints)
                    .build();
            WorkManager.getInstance(this).enqueueUniquePeriodicWork(
                    UNIQUE_WORK_NAME,
                    ExistingPeriodicWorkPolicy.KEEP,
                    req
            );
        } catch (Exception ignored) {}
    }

    public class LaujuNativeNotifyBridge {
        @JavascriptInterface
        public void syncState(String knownIdsJson, String listenedIdsJson, boolean enabled, String lang) {
            SharedPreferences prefs = getSharedPreferences(SongCheckWorker.PREFS_NAME, MODE_PRIVATE);
            prefs.edit()
                    .putString(SongCheckWorker.KEY_KNOWN_IDS, knownIdsJson == null ? "[]" : knownIdsJson)
                    .putString(SongCheckWorker.KEY_LISTENED_IDS, listenedIdsJson == null ? "[]" : listenedIdsJson)
                    .putBoolean(SongCheckWorker.KEY_ENABLED, enabled)
                    .putString(SongCheckWorker.KEY_LANG, lang == null ? "de" : lang)
                    .apply();
            if (enabled) {
                scheduleBackgroundChecks();
            } else {
                try {
                    WorkManager.getInstance(MainActivity.this).cancelUniqueWork(UNIQUE_WORK_NAME);
                } catch (Exception ignored) {}
            }
        }

        @JavascriptInterface
        public void requestPermission() {
            runOnUiThread(() -> requestNotificationPermissionIfNeeded());
        }

        @JavascriptInterface
        public boolean hasPermission() {
            return SongCheckWorker.hasNotificationPermission(MainActivity.this);
        }

        @JavascriptInterface
        public void notifyNow(String title, String body, boolean isReminder) {
            String safeTitle = (title == null ? "Lauju Musik" : title.replaceAll("[\\p{Cntrl}]", " ").trim());
            String safeBody = (body == null ? "" : body.replaceAll("[\\p{Cntrl}]", " ").trim());
            if (safeTitle.length() > 120) safeTitle = safeTitle.substring(0, 120);
            if (safeBody.length() > 300) safeBody = safeBody.substring(0, 300);
            if (safeTitle.isEmpty()) safeTitle = "Lauju Musik";
            String ch = isReminder ? SongCheckWorker.CHANNEL_REMINDER : SongCheckWorker.CHANNEL_NEW;
            int id = isReminder ? 1002 : 1001;
            SongCheckWorker.showNotification(MainActivity.this, ch, id, safeTitle, safeBody);
        }
    }
}
