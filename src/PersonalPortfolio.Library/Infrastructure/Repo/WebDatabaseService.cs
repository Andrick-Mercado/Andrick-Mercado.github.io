using System.Text.Json;
using Microsoft.JSInterop;
using PersonalPortfolio.Library.Domain;

namespace PersonalPortfolio.Library.Infrastructure.Repo;

/// <summary>
/// Reads the site data through the browser's own fetch (<c>loadSiteData</c> in index.html). HttpClient does the
/// same, but on a phone the WebAssembly interpreter needs a few hundred milliseconds just to start it up.
/// </summary>
public class WebDatabaseService(IJSRuntime jsRuntime) : IDatabaseService
{
    public async Task<WebsiteDatabaseData> GetWebsiteDatabaseDataAsync()
    {
        var json = await jsRuntime.InvokeAsync<byte[]>("loadSiteData");
        return JsonSerializer.Deserialize(json, LibraryJsonContext.Default.WebsiteDatabaseData)
               ?? throw new InvalidOperationException();
    }
}
