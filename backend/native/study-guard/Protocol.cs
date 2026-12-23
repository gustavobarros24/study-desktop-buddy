using System;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace StudyGuard
{
    public sealed class Service
    {
        public string name { get; set; }
        public List<string> hosts { get; set; }
        public List<string> packages { get; set; }
        public List<string> executables { get; set; }
    }

    public sealed class Command
    {
        public string type { get; set; }
        public int id { get; set; }
        public List<Service> services { get; set; }
    }

    internal static class Protocol
    {
        private static readonly JavaScriptSerializer Serializer = new JavaScriptSerializer();

        public static Command Parse(string line)
        {
            return Serializer.Deserialize<Command>(line);
        }

        public static void SendReady()
        {
            Send(new { type = "ready" });
        }

        public static void SendSighting(int id, Sighting sighting)
        {
            Send(new
            {
                type = "sighting",
                id = id,
                service = sighting.Service,
                kind = sighting.IsTab ? "tab" : "app",
                closable = sighting.IsClosable,
                target = new
                {
                    x = sighting.Target.Left,
                    y = sighting.Target.Top,
                    width = sighting.Target.Right - sighting.Target.Left,
                    height = sighting.Target.Bottom - sighting.Target.Top
                }
            });
        }

        public static void SendGone(int id, bool closed)
        {
            Send(new { type = "gone", id = id, closed = closed });
        }

        private static void Send(object message)
        {
            Console.Out.WriteLine(Serializer.Serialize(message));
            Console.Out.Flush();
        }
    }
}
