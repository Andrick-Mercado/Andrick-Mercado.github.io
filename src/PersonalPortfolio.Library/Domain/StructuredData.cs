using System.Text.Json.Nodes;
using PersonalPortfolio.Library.Domain.Mappers;

namespace PersonalPortfolio.Library.Domain;

/// <summary>
/// Per-page schema.org graphs derived from websiteData.json. They reference the site-wide
/// Person and WebSite nodes declared in wwwroot/index.html by their "@id".
/// </summary>
public static class StructuredData
{
    private const string PersonId = SeoConstants.SiteUrl + "/#person";
    private const string WebSiteId = SeoConstants.SiteUrl + "/#website";
    private static readonly string[] Languages = ["C#", "Java", "Python"];

    public static JsonObject ForLanding(string title, string description)
    {
        var page = Page("ProfilePage", SeoConstants.Canonical(null), title, description);
        page["mainEntity"] = Person();
        return Graph(page);
    }

    public static JsonObject ForCardsPage(OtherPages page, string title, string description)
    {
        var url = SeoConstants.Canonical(RouteMapper.GetAllCardsRoute(page.Endpoint));
        var isProjects = page.PageFormat is CardType.Project;
        var node = Page(isProjects ? "CollectionPage" : "WebPage", url, title, description);
        node["about"] = Person();

        if (isProjects)
        {
            var items = page.Cards
                .Where(card => string.IsNullOrEmpty(card.Slug) is false)
                .Select((card, index) => ListItem(index + 1, card.Title,
                    SeoConstants.Canonical(RouteMapper.GetProjectDetailRoute(page.Endpoint, card.Slug)), "url"));
            node["mainEntity"] = new JsonObject
            {
                ["@type"] = "ItemList",
                ["itemListElement"] = new JsonArray(items.ToArray<JsonNode>())
            };
        }

        return Graph(node, Breadcrumbs(("Home", SeoConstants.Canonical(null)), (page.Title, url)));
    }

    public static JsonObject ForProject(OtherPages parent, Card project, string title, string description)
    {
        var parentUrl = SeoConstants.Canonical(RouteMapper.GetAllCardsRoute(parent.Endpoint));
        var url = SeoConstants.Canonical(RouteMapper.GetProjectDetailRoute(parent.Endpoint, project.Slug));
        var hasRepository =
            project.LearnMoreUrl?.StartsWith("https://github.com/", StringComparison.OrdinalIgnoreCase) ?? false;

        // Some projects were built by a team, so the person is a contributor rather than the author.
        var work = new JsonObject
        {
            ["@type"] = hasRepository ? "SoftwareSourceCode" : "CreativeWork",
            ["@id"] = url + "#project",
            ["name"] = project.Title,
            ["description"] = project.Body,
            ["url"] = url,
            ["image"] = SeoConstants.ProjectShareImage(project.Slug),
            ["contributor"] = Person()
        };
        if (project.Tags.Count > 0) work["keywords"] = string.Join(", ", project.Tags);
        if (hasRepository)
        {
            work["codeRepository"] = project.LearnMoreUrl;
            if (project.Tags.FirstOrDefault(Languages.Contains) is { } language)
                work["programmingLanguage"] = language;
        }

        var page = Page("WebPage", url, title, description);
        page["mainEntity"] = new JsonObject { ["@id"] = url + "#project" };

        return Graph(page, work, Breadcrumbs(
            ("Home", SeoConstants.Canonical(null)), (parent.Title, parentUrl), (project.Title, url)));
    }

    private static JsonObject Graph(params JsonNode[] nodes) => new()
    {
        ["@context"] = "https://schema.org",
        ["@graph"] = new JsonArray(nodes)
    };

    private static JsonObject Page(string type, string url, string title, string description) => new()
    {
        ["@type"] = type,
        ["@id"] = url + "#webpage",
        ["url"] = url,
        ["name"] = title,
        ["description"] = description,
        ["inLanguage"] = "en",
        ["isPartOf"] = new JsonObject { ["@id"] = WebSiteId }
    };

    private static JsonObject Person() => new()
    {
        ["@type"] = "Person",
        ["@id"] = PersonId,
        ["name"] = SeoConstants.SiteName
    };

    private static JsonObject Breadcrumbs(params (string Name, string Url)[] trail) => new()
    {
        ["@type"] = "BreadcrumbList",
        ["itemListElement"] = new JsonArray(trail
            .Select((crumb, index) => ListItem(index + 1, crumb.Name, crumb.Url, "item"))
            .ToArray<JsonNode>())
    };

    private static JsonObject ListItem(int position, string name, string url, string urlProperty) => new()
    {
        ["@type"] = "ListItem",
        ["position"] = position,
        ["name"] = name,
        [urlProperty] = url
    };
}
