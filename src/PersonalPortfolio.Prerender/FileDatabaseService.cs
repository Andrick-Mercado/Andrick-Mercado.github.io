using System.Text.Json;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Repo;

namespace PersonalPortfolio.Prerender;

internal sealed class FileDatabaseService(string file) : IDatabaseService
{
    public async Task<WebsiteDatabaseData> GetWebsiteDatabaseDataAsync()
    {
        await using var stream = File.OpenRead(file);
        return await JsonSerializer.DeserializeAsync(stream, LibraryJsonContext.Default.WebsiteDatabaseData)
               ?? throw new InvalidOperationException($"{file} is empty.");
    }
}
