import java.io.*;
import javax.microedition.midlet.MIDlet;
import javax.microedition.lcdui.*;
import javax.microedition.io.*;
import javax.microedition.io.file.FileConnection;

public class Ronin extends MIDlet implements CommandListener, Runnable {
    private final Command ok = new Command("Chọn", 4, 1), back = new Command("Quay lại", 2, 1), exit = new Command("Thoát", 7, 2);
    private final TextField url = new TextField("Web", "https://ronin-cloud-vercel.vercel.app", 200, 0),
        email = new TextField("Email MEGA", "", 100, 0), pass = new TextField("Mật khẩu", "", 100, 0x10000);
    private final java.util.Vector rows = new java.util.Vector(), stack = new java.util.Vector();
    private Display display; private List list; private Form login;
    private String token, dir = "", file, name; private boolean busy;

    protected void startApp() {
        if (display != null) return;
        display = Display.getDisplay(this);
        login = new Form("Ronin Share");
        login.append(url); login.append(email); login.append(pass);
        show(login, ok, exit);
    }
    protected void pauseApp() {}
    protected void destroyApp(boolean b) {}

    private void show(Displayable d, Command a, Command b) {
        if (a != null) d.addCommand(a);
        d.addCommand(b); d.setCommandListener(this); display.setCurrent(d);
    }
    private void start() { busy = true; Form f = new Form("Ronin Share"); f.append("Đang xử lý..."); display.setCurrent(f); new Thread(this).start(); }

    public void commandAction(Command c, Displayable d) {
        if (c == exit) { notifyDestroyed(); return; }
        if (busy) return;
        if (c == back) {
            if (d != list) { display.setCurrent(list); return; }
            if (stack.isEmpty()) return;
            dir = (String) stack.lastElement(); stack.removeElementAt(stack.size() - 1);
        } else if (d == list) {
            int i = list.getSelectedIndex();
            if (i < 0 || i >= rows.size()) return;
            String[] r = (String[]) rows.elementAt(i);
            if (r[0].equals("D")) { stack.addElement(dir); dir = r[1]; } else { file = r[1]; name = r[2]; }
        }
        start();
    }

    private HttpConnection open(String query) throws IOException {
        HttpConnection h = (HttpConnection) Connector.open(url.getString().concat("/j2me").concat(query));
        if (token != null) h.setRequestProperty("x-t", token);
        return h;
    }
    private static String read(HttpConnection h) throws IOException {
        InputStream in = h.openInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[1024]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        in.close();
        return new String(o.toByteArray(), "UTF-8");
    }

    public void run() {
        HttpConnection h = null;
        try {
            if (token == null) {
                h = open("");
                h.setRequestMethod("POST");
                OutputStream o = h.openOutputStream();
                o.write(email.getString().concat("\n").concat(pass.getString()).getBytes("UTF-8")); o.close();
                String s = read(h);
                if (h.getResponseCode() != 200) throw new IOException(s);
                token = s; h.close();
            }
            if (file != null) download(); else browse();
        } catch (Exception e) {
            Form f = new Form("Lỗi"); f.append(String.valueOf(e.toString()));
            show(f, null, list == null ? exit : back);
            if (list == null) { token = null; show(login, ok, exit); }
        } finally {
            file = null; busy = false;
            try { if (h != null) h.close(); } catch (IOException ignored) {}
        }
    }

    private void browse() throws IOException {
        HttpConnection h = open("?d=".concat(dir));
        String s = read(h);
        if (h.getResponseCode() != 200) throw new IOException(s);
        h.close();
        rows.removeAllElements();
        list = new List("Kho file", 3);
        int from = 0;
        while (from < s.length()) {
            int end = s.indexOf('\n', from); if (end < 0) end = s.length();
            String line = s.substring(from, end); from = end + 1;
            int a = line.indexOf('\t'), b = line.indexOf('\t', a + 1), c = line.indexOf('\t', b + 1);
            String[] r = { line.substring(0, a), line.substring(a + 1, b), line.substring(b + 1, c) };
            rows.addElement(r);
            list.append((r[0].equals("D") ? "[+] " : "").concat(r[2]), null);
        }
        list.addCommand(back);
        show(list, null, exit);
    }

    private void download() throws IOException {
        String root = System.getProperty("fileconn.dir.memorycard");
        if (root == null) root = "file:///E:/";
        FileConnection fc = (FileConnection) Connector.open(root.concat(name));
        HttpConnection h = open("?f=".concat(file));
        try {
            if (h.getResponseCode() != 200) throw new IOException("HTTP ".concat(String.valueOf(h.getResponseCode())));
            if (fc.exists()) fc.truncate(0); else fc.create();
            InputStream in = h.openInputStream(); OutputStream out = fc.openOutputStream(); byte[] b = new byte[4096]; int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            out.close(); in.close();
            Form f = new Form("Xong"); f.append("Đã lưu: ".concat(root).concat(name)); show(f, null, back);
        } finally { h.close(); fc.close(); }
    }
}
