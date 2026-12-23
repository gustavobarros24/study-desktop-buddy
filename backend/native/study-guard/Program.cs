using System;
using System.Collections.Concurrent;
using System.Text;
using System.Threading;

namespace StudyGuard
{
    internal static class Program
    {
        private const int IdleMilliseconds = 800;
        private const int TrackingMilliseconds = 200;

        private static int Main()
        {
            Console.InputEncoding = new UTF8Encoding(false);
            Console.OutputEncoding = new UTF8Encoding(false);
            Native.UsePhysicalPixels();
            var first = Console.In.ReadLine();
            if (first == null) return 0;
            var watcher = new Watcher(new Catalog(Protocol.Parse(first).services));
            var commands = new BlockingCollection<Command>();
            new Thread(() => ReadCommands(commands)) { IsBackground = true }.Start();
            Protocol.SendReady();
            while (true)
            {
                Command command;
                var pause = watcher.HasSightings ? TrackingMilliseconds : IdleMilliseconds;
                if (!commands.TryTake(out command, pause)) watcher.Scan();
                else if (command.type == "close") watcher.Close(command.id);
            }
        }

        private static void ReadCommands(BlockingCollection<Command> commands)
        {
            string line;
            while ((line = Console.In.ReadLine()) != null) commands.Add(Protocol.Parse(line));
            Environment.Exit(0);
        }
    }
}
