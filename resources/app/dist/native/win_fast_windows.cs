using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

class WinFastWindows
{
    delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr hWnd);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextLength(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

    [StructLayout(LayoutKind.Sequential)]
    struct RECT { public int Left, Top, Right, Bottom; }

    static string Esc(string s)
    {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.Length + 8);
        foreach (char c in s)
        {
            if (c == '\\') sb.Append("\\\\");
            else if (c == '"') sb.Append("\\\"");
            else if (c == '\r') sb.Append("\\r");
            else if (c == '\n') sb.Append("\\n");
            else if (c == '\t') sb.Append("\\t");
            else if (c < 0x20) sb.AppendFormat("\\u{0:x4}", (int)c);
            else sb.Append(c);
        }
        return sb.ToString();
    }

    static void Main(string[] args)
    {
        try { SetProcessDPIAware(); } catch { }
        Console.OutputEncoding = Encoding.UTF8;
        bool fgOnly = args.Length > 0 && args[0] == "fg";
        IntPtr fg = GetForegroundWindow();
        List<string> items = new List<string>();

        EnumWindows((hWnd, lParam) =>
        {
            if (!IsWindowVisible(hWnd)) return true;
            if (fgOnly && hWnd != fg) return true;
            int ex = GetWindowLong(hWnd, -20); // GWL_EXSTYLE
            if ((ex & 0x00000080) != 0) return true; // skip WS_EX_TOOLWINDOW
            int len = GetWindowTextLength(hWnd);
            if (len <= 0) return true;
            StringBuilder titleBuf = new StringBuilder(len + 1);
            GetWindowText(hWnd, titleBuf, titleBuf.Capacity);
            string title = titleBuf.ToString().Trim();
            if (title.Length == 0 || title == "Program Manager") return true;

            StringBuilder clsBuf = new StringBuilder(256);
            GetClassName(hWnd, clsBuf, clsBuf.Capacity);
            string cls = clsBuf.ToString();

            RECT r;
            GetWindowRect(hWnd, out r);
            int w = r.Right - r.Left;
            int h = r.Bottom - r.Top;
            if (w <= 0 || h <= 0) return true;

            uint pid = 0;
            GetWindowThreadProcessId(hWnd, out pid);
            string procName = "";
            try { procName = Process.GetProcessById((int)pid).ProcessName; } catch { }

            string state = IsIconic(hWnd) ? "minimized" : (IsZoomed(hWnd) ? "maximized" : "normal");
            string isFg = (hWnd == fg) ? "true" : "false";

            items.Add(string.Format(
                "{{\"id\":{0},\"pid\":{0},\"title\":\"{1}\",\"className\":\"{2}\",\"handle\":{3},\"processName\":\"{4}\",\"state\":\"{5}\",\"isForeground\":{6},\"monitor\":\"PRIMARY\",\"bounds\":{{\"x\":{7},\"y\":{8},\"width\":{9},\"height\":{10}}}}}",
                pid, Esc(title), Esc(cls), hWnd.ToInt64(), Esc(procName), state, isFg, r.Left, r.Top, w, h
            ));
            return true;
        }, IntPtr.Zero);

        if (fgOnly)
        {
            if (items.Count > 0) Console.Write("{\"ok\":true,\"engine\":\"native-csharp-win32\",\"window\":" + items[0] + "}");
            else Console.Write("{\"ok\":false,\"engine\":\"native-csharp-win32\",\"error\":\"No foreground window\"}");
        }
        else
        {
            Console.Write("{\"ok\":true,\"engine\":\"native-csharp-win32\",\"count\":" + items.Count + ",\"windows\":[" + string.Join(",", items.ToArray()) + "]}");
        }
    }
}
