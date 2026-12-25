package de.lauri.laujumusik;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Hintergrund-Worker (Android WorkManager) für Lauju Musik:
 * - Prüft regelmäßig songs.json ohne Anmeldung und ohne Firebase.
 * - Benachrichtigt sofort bei neuen Liedern.
 * - Schickt max. 1x pro 24 Stunden eine freundliche Erinnerung, wenn noch Lieder unangehört sind.
 */
public class SongCheckWorker extends Worker {
    public static final String PREFS_NAME = "lauju_musik_notify_prefs";
    public static final String KEY_ENABLED = "notify_enabled";
    public static final String KEY_LANG = "notify_lang";
    public static final String KEY_KNOWN_IDS = "known_song_ids";
    public static final String KEY_LISTENED_IDS = "listened_song_ids";
    public static final String KEY_LAST_REMINDER_AT = "last_unlistened_reminder_at";

    public static final String CHANNEL_NEW = "lauju_new_songs";
    public static final String CHANNEL_REMINDER = "lauju_unlistened_reminder";

    private static final String CATALOG_URL =
            "https://raw.githubusercontent.com/Lauju1909/Lauju-Musik/main/songs.json";
    private static final long REMINDER_INTERVAL_MS = 24L * 60L * 60L * 1000L;

    public SongCheckWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, true)) {
            return Result.success();
        }
        if (!hasNotificationPermission(ctx)) {
            return Result.success();
        }

        ensureChannels(ctx);
        String lang = prefs.getString(KEY_LANG, "de");
        boolean isEn = "en".equalsIgnoreCase(lang);

        try {
            String raw = fetchCatalogJson();
            if (raw == null || raw.isEmpty()) {
                return Result.retry();
            }
            JSONObject root = new JSONObject(raw);
            JSONArray songs = root.optJSONArray("songs");
            if (songs == null || songs.length() == 0) {
                return Result.success();
            }

            Set<String> knownIds = parseJsonSet(prefs.getString(KEY_KNOWN_IDS, "[]"));
            Set<String> listenedIds = parseJsonSet(prefs.getString(KEY_LISTENED_IDS, "[]"));
            boolean hadKnownBefore = !knownIds.isEmpty();

            List<String> newTitles = new ArrayList<>();
            List<String> unlistenedTitles = new ArrayList<>();
            Set<String> currentIds = new HashSet<>();

            for (int i = 0; i < songs.length(); i++) {
                JSONObject s = songs.optJSONObject(i);
                if (s == null) continue;
                String id = s.optString("id", "").trim();
                String title = s.optString("title", "").trim();
                if (id.isEmpty()) continue;
                currentIds.add(id);
                if (hadKnownBefore && !knownIds.contains(id)) {
                    newTitles.add(title.isEmpty() ? id : title);
                }
                if (!listenedIds.contains(id)) {
                    unlistenedTitles.add(title.isEmpty() ? id : title);
                }
            }

            // Bekannte IDs aktualisieren
            knownIds.addAll(currentIds);
            prefs.edit().putString(KEY_KNOWN_IDS, toJsonArrayString(knownIds)).apply();

            // 1. Sofortige Benachrichtigung bei neuen Liedern
            if (!newTitles.isEmpty()) {
                String nTitle;
                String nBody;
                if (newTitles.size() == 1) {
                    nTitle = isEn ? "New song in Lauju Musik" : "Neues Lied in Lauju Musik";
                    nBody = isEn
                            ? "\"" + newTitles.get(0) + "\" is ready to listen!"
                            : "„" + newTitles.get(0) + "“ ist jetzt bereit zum Anhören!";
                } else {
                    nTitle = isEn
                            ? newTitles.size() + " new songs in Lauju Musik"
                            : newTitles.size() + " neue Lieder in Lauju Musik";
                    nBody = isEn
                            ? "Including: " + newTitles.get(0)
                            : "Unter anderem: " + newTitles.get(0);
                }
                showNotification(ctx, CHANNEL_NEW, 1001, nTitle, nBody);
                // Reminder-Zeitstempel mitsetzen, damit nicht 2 Meldungen gleichzeitig kommen
                prefs.edit().putLong(KEY_LAST_REMINDER_AT, System.currentTimeMillis()).apply();
                return Result.success();
            }

            // 2. Freundliche Erinnerung bei noch unangehörten Liedern (max. 1x pro 24 Stunden)
            long now = System.currentTimeMillis();
            long lastRem = prefs.getLong(KEY_LAST_REMINDER_AT, 0L);
            if (!unlistenedTitles.isEmpty() && (now - lastRem) >= REMINDER_INTERVAL_MS) {
                int count = unlistenedTitles.size();
                String rTitle = isEn
                        ? (count == 1 ? "1 song waiting in Lauju Musik" : count + " songs waiting in Lauju Musik")
                        : (count == 1 ? "1 Lied noch nicht angehört" : count + " Lieder noch nicht angehört");
                String rBody = isEn
                        ? "Tap to listen to \"" + unlistenedTitles.get(0) + "\""
                        : "Tippe zum Anhören von „" + unlistenedTitles.get(0) + "“";
                showNotification(ctx, CHANNEL_REMINDER, 1002, rTitle, rBody);
                prefs.edit().putLong(KEY_LAST_REMINDER_AT, now).apply();
            }

            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        }
    }

    public static boolean hasNotificationPermission(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled();
    }

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel chNew = new NotificationChannel(
                CHANNEL_NEW,
                "Neue Lieder",
                NotificationManager.IMPORTANCE_DEFAULT
        );
        chNew.setDescription("Benachrichtigung, sobald ein neues Lied in Lauju Musik verfügbar ist.");
        nm.createNotificationChannel(chNew);

        NotificationChannel chRem = new NotificationChannel(
                CHANNEL_REMINDER,
                "Erinnerung an unangehörte Lieder",
                NotificationManager.IMPORTANCE_LOW
        );
        chRem.setDescription("Freundliche Erinnerung, wenn noch Lieder nicht angehört wurden.");
        nm.createNotificationChannel(chRem);
    }

    public static void showNotification(Context ctx, String channelId, int notifId, String title, String body) {
        if (!hasNotificationPermission(ctx)) return;
        ensureChannels(ctx);
        Intent launch = new Intent(ctx, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getActivity(ctx, notifId, launch, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, channelId)
                .setSmallIcon(android.R.drawable.ic_media_play)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .setContentIntent(pi);

        NotificationManagerCompat.from(ctx).notify(notifId, builder.build());
    }

    private static String fetchCatalogJson() throws Exception {
        URL url = new URL(CATALOG_URL + "?t=" + System.currentTimeMillis());
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(10000);
        conn.setRequestProperty("User-Agent", "LaujuMusik-Android-Worker");
        try {
            if (conn.getResponseCode() != 200) return null;
            BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private static Set<String> parseJsonSet(String jsonStr) {
        Set<String> set = new HashSet<>();
        try {
            JSONArray arr = new JSONArray(jsonStr == null ? "[]" : jsonStr);
            for (int i = 0; i < arr.length(); i++) {
                String v = arr.optString(i, "").trim();
                if (!v.isEmpty()) set.add(v);
            }
        } catch (Exception ignored) {}
        return set;
    }

    private static String toJsonArrayString(Set<String> set) {
        JSONArray arr = new JSONArray();
        for (String s : set) arr.put(s);
        return arr.toString();
    }
}
