using System.Text.Json;
using System.Text.Json.Serialization;
using PersonalPortfolio.Library.Domain;

namespace PersonalPortfolio.Library.Infrastructure;

/// <summary>
/// Compile-time JSON metadata for the site data read during startup. Building the same metadata
/// through reflection is one of the slower things the WebAssembly interpreter does at boot.
/// </summary>
[JsonSourceGenerationOptions(JsonSerializerDefaults.Web)]
[JsonSerializable(typeof(WebsiteDatabaseData))]
internal partial class LibraryJsonContext : JsonSerializerContext;
