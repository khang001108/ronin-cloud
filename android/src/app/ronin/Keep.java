package app.ronin;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;
import android.os.PowerManager;

/** Giữ app sống khi đang truyền file và người dùng chuyển sang app khác. */
public class Keep extends Service {
    private PowerManager.WakeLock lock;
    @Override public int onStartCommand(Intent i, int flags, int id) {
        startForeground(1, new Notification.Builder(this).setSmallIcon(R.drawable.icon).setContentTitle("Ronin Share").setContentText("Đang truyền file…").setProgress(0, 0, true).build());
        if (lock == null) {
            lock = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ronin:transfer");
            lock.acquire(60 * 60 * 1000L);
        }
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() { if (lock != null && lock.isHeld()) lock.release(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
