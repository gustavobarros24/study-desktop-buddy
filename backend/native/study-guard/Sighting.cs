using System;
using System.Windows.Automation;

namespace StudyGuard
{
    internal sealed class Sighting
    {
        public string Key;
        public string Service;
        public IntPtr Window;
        public bool IsTab;
        public Rect Target;
        public AutomationElement CloseButton;
        public int Misses;
        public bool IsCloseRequested;

        public bool IsClosable
        {
            get { return !IsTab || CloseButton != null; }
        }

        public bool LooksLike(Sighting other)
        {
            return IsClosable == other.IsClosable && Target.Matches(other.Target);
        }

        public void Close()
        {
            if (IsTab) ((InvokePattern)CloseButton.GetCurrentPattern(InvokePattern.Pattern)).Invoke();
            else Native.RequestClose(Window);
        }
    }
}
