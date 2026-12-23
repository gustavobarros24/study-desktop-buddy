using System;

namespace StudyGuard
{
    internal sealed class WatchedWindow
    {
        private const int RefreshMilliseconds = 4000;
        private const int CaptionButtonWidth = 46;
        private const int CaptionButtonHeight = 32;

        private readonly IntPtr handle;
        private readonly string executable;
        private readonly string program;
        private Browser browser;
        private string title;
        private string service;
        private int readAt;

        public WatchedWindow(IntPtr handle, uint process, Catalog catalog)
        {
            string package;
            this.handle = handle;
            Process = process;
            Native.DescribeProcess(process, out executable, out package);
            program = catalog.FindByProgram(executable, package, Native.GetAppId(handle));
        }

        public uint Process { get; private set; }

        public Sighting Inspect(Catalog catalog, bool isForeground, bool forceRead)
        {
            if (program != null) return CreateAppSighting(program, isForeground);
            Refresh(catalog, forceRead);
            if (service == null) return null;
            var tab = browser.FindActiveTab();
            if (tab == null) return null;
            if (tab.IsStandaloneApp) return CreateAppSighting(service, isForeground);
            var isReachable = !tab.CloseBounds.IsEmpty && Native.GetFrame(handle).Contains(tab.CloseBounds);
            return Locate(new Sighting
            {
                Key = handle + "|" + tab.Identity + "|" + service,
                Service = service,
                Window = handle,
                IsTab = true,
                Target = isReachable ? tab.CloseBounds : CaptionCloseButton(),
                CloseButton = tab.CloseButton
            }, isForeground);
        }

        public void Forget()
        {
            browser = null;
            service = null;
            title = null;
        }

        private void Refresh(Catalog catalog, bool forceRead)
        {
            var currentTitle = Native.GetTitle(handle);
            var isRecent = Environment.TickCount - readAt < RefreshMilliseconds;
            if (!forceRead && isRecent && currentTitle == title && service == null) return;
            if (browser == null) browser = Browser.Open(handle, executable);
            service = browser == null ? null : catalog.FindByAddress(browser.ReadAddress());
            title = currentTitle;
            readAt = Environment.TickCount;
        }

        private Sighting CreateAppSighting(string name, bool isForeground)
        {
            return Locate(new Sighting
            {
                Key = handle + "|" + name,
                Service = name,
                Window = handle,
                Target = CaptionCloseButton()
            }, isForeground);
        }

        private Sighting Locate(Sighting sighting, bool isForeground)
        {
            if (isForeground) return sighting;
            var target = sighting.Target;
            var above = Native.GetWindowAt((target.Left + target.Right) / 2, (target.Top + target.Bottom) / 2);
            return above == handle ? sighting : null;
        }

        private Rect CaptionCloseButton()
        {
            var frame = Native.GetFrame(handle);
            var scale = Native.GetScale(handle);
            return new Rect
            {
                Left = frame.Right - (int)(CaptionButtonWidth * scale),
                Top = frame.Top,
                Right = frame.Right,
                Bottom = frame.Top + (int)(CaptionButtonHeight * scale)
            };
        }
    }
}
