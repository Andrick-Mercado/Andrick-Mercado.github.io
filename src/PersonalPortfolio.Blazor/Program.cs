// Writes the whole site as static files: every page rendered to HTML once, next to a copy of wwwroot.
// Usage: dotnet run --project src/PersonalPortfolio.Blazor [output folder]
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.JSInterop;
using PersonalPortfolio.Blazor;
using PersonalPortfolio.Library.Application.Components;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Domain.Mappers;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Repo;

var root = AppContext.BaseDirectory;
while (File.Exists(Path.Combine(root, "PersonalPortfolio.sln")) is false)
    root = Path.GetDirectoryName(root) ?? throw new InvalidOperationException("Run this from a clone of the repository.");

var source = Path.Combine(root, "src", "PersonalPortfolio.Blazor", "wwwroot");
var output = Path.GetFullPath(args.FirstOrDefault() ?? Path.Combine(root, "output"));

CopyFolder(source, output);

var repo = new WebsiteRepo(new FileDatabaseService(Path.Combine(source, "database", "websiteData.json")));
await using var services = new ServiceCollection()
    .AddLogging()
    .AddSingleton<IWebsiteRepo>(repo)
    .AddSingleton<IJSRuntime, NoJsRuntime>()
    .BuildServiceProvider();

await WritePage<LandingPage>("index.html");
await WritePage<NotFoundPage>("404.html");
foreach (var page in (await repo.GetWebsiteData()).OtherPages)
{
    await WritePage<DisplayAllCardsPage>(RouteMapper.GetAllCardsRoute(page.Endpoint) + "index.html", new()
    {
        [nameof(DisplayAllCardsPage.ClientRouteName)] = page.Endpoint
    });

    foreach (var card in page.Cards.Where(ConsoleContent.HasCaseStudy))
        await WritePage<ProjectDetailPage>(RouteMapper.GetProjectDetailRoute(page.Endpoint, card.Slug) + "index.html", new()
        {
            [nameof(ProjectDetailPage.PageEndpoint)] = page.Endpoint,
            [nameof(ProjectDetailPage.Slug)] = card.Slug
        });
}

async Task WritePage<TPage>(string file, Dictionary<string, object> parameters = null) where TPage : IComponent
{
    // One renderer per page: a renderer keeps the head tags of what it has rendered.
    await using var renderer = new HtmlRenderer(services, services.GetRequiredService<ILoggerFactory>());
    var html = await renderer.Dispatcher.InvokeAsync(async () =>
    {
        var document = await renderer.RenderComponentAsync<Document>(ParameterView.FromDictionary(new Dictionary<string, object>
        {
            [nameof(Document.WebRoot)] = source,
            [nameof(Document.Page)] = typeof(TPage),
            [nameof(Document.Parameters)] = parameters ?? []
        }));
        return document.ToHtmlString();
    });

    var path = Path.Combine(output, file);
    Directory.CreateDirectory(Path.GetDirectoryName(path)!);
    await File.WriteAllTextAsync(path, html);
    Console.WriteLine(file);
}

static void CopyFolder(string from, string to)
{
    foreach (var file in Directory.EnumerateFiles(from, "*", SearchOption.AllDirectories))
    {
        var target = Path.Combine(to, Path.GetRelativePath(from, file));
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        File.Copy(file, target, overwrite: true);
    }
}

/// <summary>HeadOutlet asks for a JavaScript runtime, but only uses it in a browser.</summary>
internal sealed class NoJsRuntime : IJSRuntime
{
    public ValueTask<T> InvokeAsync<T>(string identifier, object[] args) => throw new NotSupportedException();
    public ValueTask<T> InvokeAsync<T>(string identifier, CancellationToken token, object[] args) => throw new NotSupportedException();
}
