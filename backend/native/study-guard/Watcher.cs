using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Automation;

namespace StudyGuard
{
    internal sealed class Watcher
    {
        private const int ToleratedMisses = 3;

        private readonly Catalog catalog;
        private readonly Dictionary<IntPtr, WatchedWindow> windows = new Dictionary<IntPtr, WatchedWindow>();
        private readonly Dictionary<int, Sighting> sightings = new Dictionary<int, Sighting>();
        private int lastId;

        public Watcher(Catalog catalog)
        {
            this.catalog = catalog;
        }

        public bool HasSightings
        {
            get { return sightings.Count > 0; }
        }

        public void Scan()
        {
            Publish(Observe(HasSightings));
        }

        public void Close(int id)
        {
            var current = Observe(true);
            Sighting known;
            var match = sightings.TryGetValue(id, out known)
                ? current.FirstOrDefault(sighting => sighting.Key == known.Key && sighting.IsClosable)
                : null;
            Publish(current);
            if (match == null) return;
            sightings[id].IsCloseRequested = true;
            try
            {
                match.Close();
            }
            catch (Exception error)
            {
                if (!IsVanishedElement(error)) throw;
            }
        }

        private List<Sighting> Observe(bool forceRead)
        {
            var foreground = Native.GetForegroundWindow();
            var usable = Native.GetUsableWindows();
            foreach (var closed in windows.Keys.Except(usable).ToList()) windows.Remove(closed);
            return usable
                .OrderBy(window => window == foreground ? 0 : 1)
                .Select(window => Inspect(window, window == foreground, forceRead))
                .Where(sighting => sighting != null)
                .ToList();
        }

        private Sighting Inspect(IntPtr handle, bool isForeground, bool forceRead)
        {
            var process = Native.GetProcessId(handle);
            WatchedWindow window;
            if (!windows.TryGetValue(handle, out window) || window.Process != process)
            {
                window = new WatchedWindow(handle, process, catalog);
                windows[handle] = window;
            }
            try
            {
                return window.Inspect(catalog, isForeground, forceRead);
            }
            catch (Exception error)
            {
                if (!IsVanishedElement(error)) throw;
                window.Forget();
                return null;
            }
        }

        private void Publish(List<Sighting> current)
        {
            foreach (var known in sightings.ToList())
            {
                if (current.Any(sighting => sighting.Key == known.Value.Key)) continue;
                if (!known.Value.IsCloseRequested && ++known.Value.Misses <= ToleratedMisses) continue;
                sightings.Remove(known.Key);
                Protocol.SendGone(known.Key, known.Value.IsCloseRequested);
            }
            foreach (var sighting in current)
            {
                var id = sightings.Where(known => known.Value.Key == sighting.Key).Select(known => known.Key).FirstOrDefault();
                if (id != 0 && sightings[id].LooksLike(sighting))
                {
                    sightings[id].Misses = 0;
                    continue;
                }
                if (id == 0) id = ++lastId;
                else sighting.IsCloseRequested = sightings[id].IsCloseRequested;
                sightings[id] = sighting;
                Protocol.SendSighting(id, sighting);
            }
        }

        private static bool IsVanishedElement(Exception error)
        {
            return error is ElementNotAvailableException
                || error is ElementNotEnabledException
                || error is InvalidOperationException
                || error is TimeoutException
                || error is COMException;
        }
    }
}
