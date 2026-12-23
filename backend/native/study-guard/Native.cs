using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

namespace StudyGuard
{
    [StructLayout(LayoutKind.Sequential)]
    internal struct Rect
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;

        public bool IsEmpty
        {
            get { return Right <= Left || Bottom <= Top; }
        }

        public bool Contains(Rect other)
        {
            return Left <= other.Left && Top <= other.Top && Right >= other.Right && Bottom >= other.Bottom;
        }

        public bool Matches(Rect other)
        {
            return Left == other.Left && Top == other.Top && Right == other.Right && Bottom == other.Bottom;
        }
    }

    [StructLayout(LayoutKind.Sequential)]
    internal struct Point
    {
        public int X;
        public int Y;
    }

    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    internal struct PropertyKey
    {
        public Guid Format;
        public int Id;
    }

    [StructLayout(LayoutKind.Sequential)]
    internal struct PropertyVariant
    {
        public ushort Type;
        public ushort Reserved1;
        public ushort Reserved2;
        public ushort Reserved3;
        public IntPtr Value;
        public IntPtr Extra;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint index, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropertyVariant value);
        void SetValue(ref PropertyKey key, ref PropertyVariant value);
        void Commit();
    }

    internal static class Native
    {
        private const int CloakedAttribute = 14;
        private const int FrameBoundsAttribute = 9;
        private const uint RootAncestor = 2;
        private const uint CloseMessage = 0x0010;
        private const uint QueryLimitedInformation = 0x1000;
        private const ushort UnicodeString = 31;
        private static readonly IntPtr PerMonitorAwareV2 = new IntPtr(-4);
        private static Guid propertyStoreId = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");

        private delegate bool WindowCallback(IntPtr window, IntPtr parameter);

        [DllImport("user32.dll")]
        private static extern bool SetProcessDpiAwarenessContext(IntPtr context);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(WindowCallback callback, IntPtr parameter);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr window);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr window);

        [DllImport("user32.dll")]
        private static extern bool IsHungAppWindow(IntPtr window);

        [DllImport("user32.dll")]
        public static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);

        [DllImport("user32.dll")]
        private static extern IntPtr WindowFromPoint(Point point);

        [DllImport("user32.dll")]
        private static extern IntPtr GetAncestor(IntPtr window, uint kind);

        [DllImport("user32.dll")]
        private static extern uint GetDpiForWindow(IntPtr window);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetWindowText(IntPtr window, StringBuilder text, int capacity);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool PostMessage(IntPtr window, uint message, IntPtr first, IntPtr second);

        [DllImport("dwmapi.dll")]
        private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out int value, int size);

        [DllImport("dwmapi.dll")]
        private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out Rect value, int size);

        [DllImport("kernel32.dll")]
        private static extern IntPtr OpenProcess(uint access, bool inherit, uint process);

        [DllImport("kernel32.dll")]
        private static extern bool CloseHandle(IntPtr handle);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
        private static extern bool QueryFullProcessImageName(IntPtr process, uint flags, StringBuilder path, ref uint length);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetPackageFamilyName(IntPtr process, ref uint length, StringBuilder name);

        [DllImport("shell32.dll")]
        private static extern int SHGetPropertyStoreForWindow(IntPtr window, ref Guid id, out IPropertyStore store);

        [DllImport("ole32.dll")]
        private static extern int PropVariantClear(ref PropertyVariant value);

        public static void UsePhysicalPixels()
        {
            SetProcessDpiAwarenessContext(PerMonitorAwareV2);
        }

        public static List<IntPtr> GetUsableWindows()
        {
            var windows = new List<IntPtr>();
            EnumWindows((window, parameter) =>
            {
                if (IsUsable(window)) windows.Add(window);
                return true;
            }, IntPtr.Zero);
            return windows;
        }

        public static bool IsUsable(IntPtr window)
        {
            int cloaked;
            return IsWindowVisible(window)
                && !IsIconic(window)
                && !IsHungAppWindow(window)
                && (DwmGetWindowAttribute(window, CloakedAttribute, out cloaked, sizeof(int)) != 0 || cloaked == 0);
        }

        public static uint GetProcessId(IntPtr window)
        {
            uint process;
            GetWindowThreadProcessId(window, out process);
            return process;
        }

        public static string GetTitle(IntPtr window)
        {
            var text = new StringBuilder(512);
            GetWindowText(window, text, text.Capacity);
            return text.ToString();
        }

        public static Rect GetFrame(IntPtr window)
        {
            Rect frame;
            DwmGetWindowAttribute(window, FrameBoundsAttribute, out frame, Marshal.SizeOf(typeof(Rect)));
            return frame;
        }

        public static double GetScale(IntPtr window)
        {
            var dpi = GetDpiForWindow(window);
            return dpi == 0 ? 1 : dpi / 96.0;
        }

        public static IntPtr GetWindowAt(int x, int y)
        {
            return GetAncestor(WindowFromPoint(new Point { X = x, Y = y }), RootAncestor);
        }

        public static void RequestClose(IntPtr window)
        {
            PostMessage(window, CloseMessage, IntPtr.Zero, IntPtr.Zero);
        }

        public static void DescribeProcess(uint process, out string executable, out string package)
        {
            executable = "";
            package = "";
            var handle = OpenProcess(QueryLimitedInformation, false, process);
            if (handle == IntPtr.Zero) return;
            try
            {
                var path = new StringBuilder(1024);
                var pathLength = (uint)path.Capacity;
                if (QueryFullProcessImageName(handle, 0, path, ref pathLength)) executable = Path.GetFileName(path.ToString());
                var family = new StringBuilder(256);
                var familyLength = (uint)family.Capacity;
                if (GetPackageFamilyName(handle, ref familyLength, family) == 0) package = family.ToString();
            }
            finally
            {
                CloseHandle(handle);
            }
        }

        public static string GetAppId(IntPtr window)
        {
            IPropertyStore store;
            if (SHGetPropertyStoreForWindow(window, ref propertyStoreId, out store) != 0) return "";
            var key = new PropertyKey { Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = 5 };
            var value = new PropertyVariant();
            try
            {
                store.GetValue(ref key, out value);
                return value.Type == UnicodeString ? Marshal.PtrToStringUni(value.Value) ?? "" : "";
            }
            finally
            {
                PropVariantClear(ref value);
                Marshal.ReleaseComObject(store);
            }
        }
    }
}
