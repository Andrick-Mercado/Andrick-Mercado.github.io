using System.Text.Json;
using PersonalPortfolio.Library.Domain;

namespace PersonalPortfolio.Library.Infrastructure.Repo;

public class FileDatabaseService(string path) : IDatabaseService
{
    public async Task<WebsiteDatabaseData> GetWebsiteDatabaseDataAsync()
    {
        await using var file = File.OpenRead(path);
        return await JsonSerializer.DeserializeAsync(file, LibraryJsonContext.Default.WebsiteDatabaseData)
               ?? throw new InvalidOperationException($"{path} is empty.");
    }
}
