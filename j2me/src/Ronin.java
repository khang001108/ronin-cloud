import java.io.*;
import java.util.Vector;
import javax.microedition.midlet.MIDlet;
import javax.microedition.lcdui.*;
import javax.microedition.io.*;
import javax.microedition.io.file.FileConnection;
import javax.microedition.rms.RecordStore;

public class Ronin extends MIDlet implements CommandListener, Runnable {
    private final Command ok = new Command("Mở", 4, 1), back = new Command("Quay lại", 2, 1),
        out = new Command("Đăng xuất", 1, 3), exit = new Command("Thoát", 7, 4);
    private final TextField url = new TextField("Web", "https://ronin-cloud.vercel.app", 200, 0),
        email = new TextField("Email MEGA", "", 100, 0), pass = new TextField("Mật khẩu MEGA", "", 100, 0x10000);
    private final Vector rows = new Vector(), stack = new Vector();
    private Display display; private Form login; private View view;
    private String token, dir = "", file, name, note = ""; private long size; private int percent = -1; private boolean busy;

    protected void startApp() {
        if (display != null) return;
        display = Display.getDisplay(this);
        login = new Form("Ronin Share - Đăng nhập");
        login.append(url); login.append(email); login.append(pass);
        login.addCommand(ok); login.addCommand(exit); login.setCommandListener(this);
        view = new View();
        view.addCommand(ok); view.addCommand(back); view.addCommand(out); view.addCommand(exit); view.setCommandListener(this);
        String saved = load();
        if (saved != null) {
            token = saved; display.setCurrent(view); start();
        } else display.setCurrent(login);
    }
    protected void pauseApp() {}
    protected void destroyApp(boolean b) {}

    private String load() {
        try {
            RecordStore r = RecordStore.openRecordStore("ronin", true);
            String s = r.getNumRecords() > 0 ? new String(r.getRecord(1), "UTF-8") : null;
            r.closeRecordStore(); return s;
        } catch (Exception e) { return null; }
    }
    private void save(String s) {
        try {
            RecordStore.deleteRecordStore("ronin");
        } catch (Exception ignored) {}
        if (s == null) return;
        try {
            RecordStore r = RecordStore.openRecordStore("ronin", true); byte[] b = s.getBytes("UTF-8");
            r.addRecord(b, 0, b.length); r.closeRecordStore();
        } catch (Exception ignored) {}
    }
    private void start() { busy = true; percent = -1; note = ""; new Thread(this).start(); view.repaint(); }

    public void commandAction(Command c, Displayable d) {
        if (c == exit) { notifyDestroyed(); return; }
        if (busy) return;
        if (d == login) { token = null; dir = ""; display.setCurrent(view); start(); return; }
        if (c == out) { save(null); token = null; rows.removeAllElements(); stack.removeAllElements(); display.setCurrent(login); }
        else if (c == back) {
            if (stack.isEmpty()) return;
            dir = (String) stack.lastElement(); stack.removeElementAt(stack.size() - 1); start();
        } else view.open();
    }

    private HttpConnection http(String query) throws IOException {
        HttpConnection h = (HttpConnection) Connector.open(url.getString().concat("/j2me").concat(query));
        if (token != null) h.setRequestProperty("x-t", token);
        return h;
    }
    private static String read(HttpConnection h) throws IOException {
        InputStream in = h.openInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[1024]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        in.close();
        String s = new String(o.toByteArray(), "UTF-8");
        if (h.getResponseCode() != 200) throw new IOException(s);
        return s;
    }

    public void run() {
        try {
            if (token == null) {
                HttpConnection h = http("");
                h.setRequestMethod("POST");
                OutputStream o = h.openOutputStream();
                o.write(email.getString().concat("\n").concat(pass.getString()).getBytes("UTF-8")); o.close();
                token = read(h); h.close(); save(token);
            }
            if (file != null) download(); else browse();
        } catch (Exception e) {
            note = String.valueOf(e.toString());
            if (rows.isEmpty()) { save(null); token = null; Form f = new Form("Lỗi"); f.append(note); f.addCommand(back); f.addCommand(exit);
                f.setCommandListener(new CommandListener() { public void commandAction(Command c, Displayable d) { if (c == exit) notifyDestroyed(); else display.setCurrent(login); } });
                display.setCurrent(f); }
        } finally { file = null; busy = false; percent = -1; view.repaint(); }
    }

    private void browse() throws IOException {
        HttpConnection h = http("?d=".concat(dir));
        String s = read(h); h.close();
        rows.removeAllElements();
        int from = 0;
        while (from < s.length()) {
            int end = s.indexOf('\n', from); if (end < 0) end = s.length();
            String line = s.substring(from, end); from = end + 1;
            int a = line.indexOf('\t'), b = line.indexOf('\t', a + 1), c = line.indexOf('\t', b + 1);
            rows.addElement(new String[] { line.substring(0, a), line.substring(a + 1, b), line.substring(b + 1, c), line.substring(c + 1) });
        }
        view.sel = 0; view.top = 0;
    }

    private void download() throws IOException {
        String root = System.getProperty("fileconn.dir.memorycard");
        if (root == null) root = "file:///E:/";
        FileConnection fc = (FileConnection) Connector.open(root.concat(name));
        HttpConnection h = http("?f=".concat(file));
        try {
            if (h.getResponseCode() != 200) throw new IOException("HTTP ".concat(String.valueOf(h.getResponseCode())));
            if (fc.exists()) fc.truncate(0); else fc.create();
            InputStream in = h.openInputStream(); OutputStream o = fc.openOutputStream(); byte[] b = new byte[4096]; int n; long got = 0;
            while ((n = in.read(b)) > 0) {
                o.write(b, 0, n); got += n;
                int p = size > 0 ? (int) (got * 100 / size) : 0;
                if (p != percent) { percent = p; view.repaint(); }
            }
            o.close(); in.close();
            note = "Đã lưu: ".concat(name);
        } finally { h.close(); fc.close(); }
    }

    static String human(long n) {
        if (n >= 1048576) return String.valueOf(n / 1048576).concat(" MB");
        return String.valueOf((n + 1023) / 1024).concat(" KB");
    }

    class View extends Canvas {
        int sel, top, rowH = 40, head = 36, downY, downTop; boolean moved;
        private final Font bold = Font.getFont(0, 1, 0), small = Font.getFont(0, 0, 8);

        void open() {
            if (busy || sel >= rows.size()) return;
            String[] r = (String[]) rows.elementAt(sel);
            if (r[0].equals("D")) { stack.addElement(dir); dir = r[1]; }
            else { file = r[1]; name = r[2]; size = Long.parseLong(r[3]); }
            start();
        }
        private String fit(String s, Font f, int w) {
            if (f.stringWidth(s) <= w) return s;
            int n = s.length();
            while (n > 1 && f.stringWidth(s.substring(0, n).concat("..")) > w) n--;
            return s.substring(0, n).concat("..");
        }
        private int color(String n) {
            String e = n.substring(n.lastIndexOf('.') + 1).toLowerCase();
            if ("jpg jpeg png gif bmp".indexOf(e) >= 0) return 0xef4444;
            if ("mp3 amr wav aac mid".indexOf(e) >= 0) return 0xec4899;
            if ("mp4 3gp avi mkv".indexOf(e) >= 0) return 0x8b5cf6;
            if ("jar jad sis sisx apk".indexOf(e) >= 0) return 0x0d9488;
            if ("zip rar 7z".indexOf(e) >= 0) return 0xa16207;
            if ("xls xlsx csv".indexOf(e) >= 0) return 0x16a34a;
            return 0x2563eb;
        }
        protected void paint(Graphics g) {
            int w = getWidth(), h = getHeight();
            g.setColor(0x121316); g.fillRect(0, 0, w, h);
            rowH = bold.getHeight() + small.getHeight() + 10;
            int fit = Math.max(1, (h - head) / rowH);
            if (sel < top) top = sel;
            if (!moved && sel >= top + fit) top = sel - fit + 1;
            for (int i = top; i < rows.size() && i <= top + fit; i++) {
                String[] r = (String[]) rows.elementAt(i);
                int y = head + (i - top) * rowH;
                g.setColor(i == sel ? 0x3a2418 : 0x1d1e22); g.fillRoundRect(4, y + 2, w - 12, rowH - 4, 12, 12);
                if (i == sel) { g.setColor(0xff6a13); g.drawRoundRect(4, y + 2, w - 13, rowH - 5, 12, 12); }
                int iy = y + rowH / 2 - 11;
                if (r[0].equals("D")) { g.setColor(0xe5a11a); g.fillRoundRect(11, iy, 12, 8, 4, 4); g.fillRoundRect(11, iy + 4, 24, 17, 5, 5); }
                else { g.setColor(color(r[2])); g.fillRoundRect(13, iy, 19, 23, 6, 6); g.setColor(0xffffff); g.fillRect(17, iy + 8, 11, 2); g.fillRect(17, iy + 13, 11, 2); }
                g.setFont(bold); g.setColor(0xececef); g.drawString(fit(r[2], bold, w - 56), 42, y + 5, 20);
                g.setFont(small); g.setColor(0x8b8d94); g.drawString(r[0].equals("D") ? "Thư mục" : human(Long.parseLong(r[3])), 42, y + 5 + bold.getHeight(), 20);
            }
            if (rows.size() > fit) { g.setColor(0xff6a13); g.fillRect(w - 4, head + (h - head) * top / rows.size(), 3, Math.max(8, (h - head) * fit / rows.size())); }
            g.setColor(0xff6a13); g.fillRect(0, 0, w, head);
            g.setColor(0xffffff); g.fillArc(8, 15, 14, 12, 0, 360); g.fillArc(14, 9, 16, 16, 0, 360); g.fillArc(23, 15, 13, 12, 0, 360); g.fillRect(14, 19, 16, 8);
            g.setFont(bold); g.drawString("Ronin Share", 42, (head - bold.getHeight()) / 2, 20);
            if (busy || note.length() > 0) {
                int by = h - 44;
                g.setColor(0x26272d); g.fillRoundRect(6, by, w - 12, 40, 12, 12);
                g.setFont(small); g.setColor(0xffffff); g.drawString(fit(busy ? (percent < 0 ? "Đang tải..." : String.valueOf(percent).concat("% ").concat(name)) : note, small, w - 30), 14, by + 5, 20);
                if (busy) { g.setColor(0x44464e); g.fillRoundRect(14, by + 27, w - 28, 7, 6, 6); g.setColor(0xff6a13); g.fillRoundRect(14, by + 27, percent < 0 ? (w - 28) / 3 : (w - 28) * percent / 100, 7, 6, 6); }
            } else if (rows.isEmpty()) { g.setFont(small); g.setColor(0x8b8d94); g.drawString("Thư mục trống", w / 2, h / 2, 17); }
        }
        protected void keyPressed(int k) {
            int a = getGameAction(k); moved = false; note = "";
            if (a == 1 && rows.size() > 0) sel = (sel + rows.size() - 1) % rows.size();
            else if (a == 6 && rows.size() > 0) sel = (sel + 1) % rows.size();
            else if (a == 8) open();
            repaint();
        }
        protected void keyRepeated(int k) { keyPressed(k); }
        protected void pointerPressed(int x, int y) { downY = y; downTop = top; moved = false; note = ""; }
        protected void pointerDragged(int x, int y) {
            if (Math.abs(y - downY) < 8) return;
            moved = true;
            top = Math.max(0, Math.min(rows.size() - 1, downTop + (downY - y) / rowH));
            sel = top; repaint();
        }
        protected void pointerReleased(int x, int y) {
            if (moved || y < head) { repaint(); return; }
            int i = top + (y - head) / rowH;
            if (i < rows.size()) { sel = i; open(); }
            repaint();
        }
    }
}
