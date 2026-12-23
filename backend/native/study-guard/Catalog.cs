using System;
using System.Collections.Generic;

namespace StudyGuard
{
    internal sealed class Catalog
    {
        private readonly Dictionary<string, string> hosts = CreateIndex();
        private readonly Dictionary<string, string> packages = CreateIndex();
        private readonly Dictionary<string, string> executables = CreateIndex();

        public Catalog(IEnumerable<Service> services)
        {
            foreach (var service in services)
            {
                foreach (var host in service.hosts) hosts[host] = service.name;
                foreach (var package in service.packages) packages[package] = service.name;
                foreach (var executable in service.executables) executables[executable] = service.name;
            }
        }

        public string FindByAddress(string address)
        {
            Uri uri;
            var text = address.Trim();
            if (text.Length == 0 || text.IndexOf(' ') >= 0) return null;
            if (text.IndexOf("://", StringComparison.Ordinal) < 0) text = "https://" + text;
            if (!Uri.TryCreate(text, UriKind.Absolute, out uri)) return null;
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return null;
            for (var host = uri.Host.TrimEnd('.'); host.Length > 0; host = ParentOf(host))
            {
                string service;
                if (hosts.TryGetValue(host, out service)) return service;
            }
            return null;
        }

        public string FindByProgram(string executable, string package, string appId)
        {
            string service;
            if (executables.TryGetValue(executable, out service)) return service;
            if (packages.TryGetValue(PackageNameOf(package), out service)) return service;
            return packages.TryGetValue(PackageNameOf(appId), out service) ? service : null;
        }

        private static string ParentOf(string host)
        {
            var dot = host.IndexOf('.');
            return dot < 0 ? "" : host.Substring(dot + 1);
        }

        private static string PackageNameOf(string identity)
        {
            var separator = identity.IndexOf('_');
            return separator < 0 ? identity : identity.Substring(0, separator);
        }

        private static Dictionary<string, string> CreateIndex()
        {
            return new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        }
    }
}
