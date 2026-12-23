using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows.Automation;

namespace StudyGuard
{
    internal sealed class ActiveTab
    {
        public string Identity;
        public AutomationElement CloseButton;
        public Rect CloseBounds;
        public bool IsStandaloneApp;
    }

    internal abstract class Browser
    {
        private static readonly Condition TabItems =
            new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.TabItem);
        private static readonly Condition Buttons =
            new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Button);

        protected readonly AutomationElement Root;

        protected Browser(AutomationElement root)
        {
            Root = root;
        }

        public static Browser Open(IntPtr window, string executable)
        {
            switch (executable.ToLowerInvariant())
            {
                case "msedge.exe":
                case "chrome.exe":
                case "brave.exe":
                    return new ChromiumBrowser(AutomationElement.FromHandle(window));
                case "firefox.exe":
                    return new FirefoxBrowser(AutomationElement.FromHandle(window));
                default:
                    return null;
            }
        }

        public abstract string ReadAddress();

        protected abstract AutomationElement FindTabStrip();

        protected abstract bool IsBrowserTab(AutomationElement tab);

        protected abstract bool IsCloseButton(AutomationElement button);

        protected abstract bool HasVisibleToolbar();

        public ActiveTab FindActiveTab()
        {
            var strip = FindTabStrip();
            if (strip == null) return null;
            var tabs = FindTabs(strip);
            var selected = tabs.Where(IsSelected).ToList();
            if (selected.Count != 1) return null;
            var closeButton = selected[0].FindAll(TreeScope.Children, Buttons)
                .Cast<AutomationElement>()
                .FirstOrDefault(IsCloseButton);
            var isExposed = HasVisibleToolbar();
            return new ActiveTab
            {
                Identity = string.Join(".", selected[0].GetRuntimeId()),
                CloseButton = closeButton,
                CloseBounds = closeButton != null && isExposed ? BoundsOf(closeButton) : new Rect(),
                IsStandaloneApp = tabs.Count == 1 && !isExposed
            };
        }

        protected static string ReadValue(AutomationElement element)
        {
            object pattern;
            return element.TryGetCurrentPattern(ValuePattern.Pattern, out pattern)
                ? ((ValuePattern)pattern).Current.Value ?? ""
                : "";
        }

        protected static Condition ByClass(string name)
        {
            return new PropertyCondition(AutomationElement.ClassNameProperty, name);
        }

        protected static Condition ById(string id)
        {
            return new PropertyCondition(AutomationElement.AutomationIdProperty, id);
        }

        protected static bool IsShown(AutomationElement element)
        {
            return !element.Current.IsOffscreen && !BoundsOf(element).IsEmpty;
        }

        private List<AutomationElement> FindTabs(AutomationElement strip)
        {
            using (new CacheRequest { TreeFilter = Automation.RawViewCondition }.Activate())
            {
                return strip.FindAll(TreeScope.Descendants, TabItems)
                    .Cast<AutomationElement>()
                    .Where(IsBrowserTab)
                    .ToList();
            }
        }

        private static bool IsSelected(AutomationElement tab)
        {
            object pattern;
            return tab.TryGetCurrentPattern(SelectionItemPattern.Pattern, out pattern)
                && ((SelectionItemPattern)pattern).Current.IsSelected;
        }

        private static Rect BoundsOf(AutomationElement element)
        {
            var bounds = element.Current.BoundingRectangle;
            if (bounds.IsEmpty) return new Rect();
            return new Rect
            {
                Left = (int)bounds.Left,
                Top = (int)bounds.Top,
                Right = (int)bounds.Right,
                Bottom = (int)bounds.Bottom
            };
        }
    }

    internal sealed class ChromiumBrowser : Browser
    {
        private static readonly Condition Icons = ByClass("LocationIconView");
        private readonly AutomationElement addressBar;
        private readonly AutomationElement locationBar;

        public ChromiumBrowser(AutomationElement root) : base(root)
        {
            addressBar = root.FindFirst(TreeScope.Descendants, ByClass("OmniboxViewViews"));
            locationBar = addressBar == null ? null : TreeWalker.RawViewWalker.GetParent(addressBar);
        }

        public override string ReadAddress()
        {
            if (addressBar == null || addressBar.Current.HasKeyboardFocus || !IsCommitted()) return "";
            return ReadValue(addressBar);
        }

        protected override AutomationElement FindTabStrip()
        {
            return Root;
        }

        protected override bool IsBrowserTab(AutomationElement tab)
        {
            var name = tab.Current.ClassName;
            return name == "Tab" || name == "EdgeTab";
        }

        protected override bool IsCloseButton(AutomationElement button)
        {
            return button.Current.ClassName.EndsWith("TabCloseButton", StringComparison.Ordinal);
        }

        protected override bool HasVisibleToolbar()
        {
            return IsShown(addressBar);
        }

        private bool IsCommitted()
        {
            var roles = locationBar.FindAll(TreeScope.Children, Icons)
                .Cast<AutomationElement>()
                .Select(icon => icon.Current.ControlType)
                .ToList();
            if (roles.Contains(ControlType.Image)) return false;
            return roles.Contains(ControlType.Button) || !IsShown(addressBar);
        }
    }

    internal sealed class FirefoxBrowser : Browser
    {
        private static readonly Condition ShownDocuments = new AndCondition(
            new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Document),
            new PropertyCondition(AutomationElement.IsOffscreenProperty, false));

        public FirefoxBrowser(AutomationElement root) : base(root)
        {
        }

        public override string ReadAddress()
        {
            var document = Root.FindFirst(TreeScope.Descendants, ShownDocuments);
            return document == null ? "" : ReadValue(document);
        }

        protected override AutomationElement FindTabStrip()
        {
            return Root.FindFirst(TreeScope.Descendants, ById("tabbrowser-tabs"));
        }

        protected override bool IsBrowserTab(AutomationElement tab)
        {
            return tab.Current.ClassName.StartsWith("tabbrowser-tab", StringComparison.Ordinal);
        }

        protected override bool IsCloseButton(AutomationElement button)
        {
            return button.Current.ClassName.StartsWith("tab-close-button", StringComparison.Ordinal);
        }

        protected override bool HasVisibleToolbar()
        {
            var addressBar = Root.FindFirst(TreeScope.Descendants, ById("urlbar"));
            return addressBar != null && IsShown(addressBar);
        }
    }
}
