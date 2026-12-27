using System.Text.Json;
using System.Text.Json.Serialization;
using PersonalPortfolio.Library.Domain;

namespace PersonalPortfolio.Library.Infrastructure;

/// <summary>Compile-time JSON metadata for the site data.</summary>
[JsonSourceGenerationOptions(JsonSerializerDefaults.Web)]
[JsonSerializable(typeof(WebsiteDatabaseData))]
internal partial class LibraryJsonContext : JsonSerializerContext;
