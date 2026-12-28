// Writes every page of the published site as HTML, so that visitors and crawlers can read it before the app has started.
// Usage: dotnet run --project src/PersonalPortfolio.Prerender -- <published wwwroot>
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using PersonalPortfolio.Blazor;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Domain.Mappers;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Prerender;

const string appPlaceholder = "<div id=\"app\">Loading...</div>";

if (args is not [var root] || File.Exists(Path.Combine(root, "index.html")) is false)
{
    Console.Error.WriteLine("Pass the wwwroot folder of the published site.");
    return 1;
}

var shell = await File.ReadAllTextAsync(Path.Combine(root, "index.html"));
if (shell.Contains(appPlaceholder) is false)
{
    Console.Error.WriteLine($"index.html has no '{appPlaceholder}'. Publish the site again: pages can only be written once.");
    return 1;
}

// Every page brings its own title, and the comments are for readers of the source.
shell = Title().Replace(Comment().Replace(shell, ""), "");

var repo = new WebsiteRepo(new FileDatabaseService(Path.Combine(root, "database", "websiteData.json")));
await using var services = new ServiceCollection().AddPrerendering(repo).BuildServiceProvider();

await WritePageAsync("", "index.html");
// No page has this address, so the router shows the not-found page. GitHub Pages serves it for unknown addresses.
await WritePageAsync("404.html", "404.html");
foreach (var page in (await repo.GetWebsiteData()).OtherPages)
{
    var pageRoute = RouteMapper.GetAllCardsRoute(page.Endpoint);
    await WritePageAsync(pageRoute, $"{pageRoute}index.html");

    foreach (var card in page.Cards.Where(card => string.IsNullOrEmpty(card.Slug) is false))
    {
        var cardRoute = RouteMapper.GetProjectDetailRoute(page.Endpoint, card.Slug);
        await WritePageAsync(cardRoute, $"{cardRoute}index.html");
    }
}

return 0;

async Task WritePageAsync(string route, string file)
{
    // Scoped services, such as the address and what the layout shows, belong to one page.
    await using var scope = services.CreateAsyncScope();
    scope.ServiceProvider.GetRequiredService<PageAddress>().Set(route);
    await using var renderer = new HtmlRenderer(scope.ServiceProvider, scope.ServiceProvider.GetRequiredService<ILoggerFactory>());

    var (head, body) = await renderer.Dispatcher.InvokeAsync(async () =>
    {
        // Rendered first, because it collects the head tags of the page while that renders.
        var headOutlet = await renderer.RenderComponentAsync<HeadOutlet>();
        var app = await renderer.RenderComponentAsync<App>();
        return (headOutlet.ToHtmlString(), app.ToHtmlString());
    });

    var html = shell
        .Replace("</head>", $"{head}</head>")
        .Replace(appPlaceholder, $"<div id=\"app\">{body}</div>");

    var path = Path.Combine(root, file);
    Directory.CreateDirectory(Path.GetDirectoryName(path)!);
    await File.WriteAllTextAsync(path, html);
    Console.WriteLine(file);
}

internal partial class Program
{
    [GeneratedRegex(@"<title>.*?</title>\s*")]
    private static partial Regex Title();

    [GeneratedRegex(@"<!--.*?-->\s*", RegexOptions.Singleline)]
    private static partial Regex Comment();
}
