package app.atlas;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

/** Schedules automations with exact alarms, survives reboots, and wakes Atlas to run them. */
public class Alarms extends BroadcastReceiver {
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("atlas_alarms", Context.MODE_PRIVATE); }

    private static PendingIntent pi(Context c, String id) {
        Intent i = new Intent(c, Alarms.class).setAction("app.atlas.AUTO").putExtra("id", id);
        return PendingIntent.getBroadcast(c, id.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void set(Context c, String id, long at) {
        prefs(c).edit().putLong(id, at).apply();
        arm(c, id, at);
    }

    private static void arm(Context c, String id, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi(c, id));
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi(c, id));
        } catch (Exception e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi(c, id));
        }
    }

    static void cancel(Context c, String id) {
        prefs(c).edit().remove(id).apply();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pi(c, id));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || "android.intent.action.MY_PACKAGE_REPLACED".equals(a)) {
            long now = System.currentTimeMillis();
            for (java.util.Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) {
                long at = (Long) e.getValue();
                arm(c, e.getKey(), Math.max(at, now + 60000));
            }
            return;
        }
        String id = intent.getStringExtra("id");
        if (id == null) return;
        prefs(c).edit().remove(id).apply();
        Intent s = new Intent(c, WorkService.class).putExtra("text", "Running an automation");
        try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s); } catch (Exception ignored) {}
        MainActivity.ensureWeb(c);
        MainActivity.runJs("window.Atlas && Atlas.runAuto(" + org.json.JSONObject.quote(id) + ")");
    }
}
