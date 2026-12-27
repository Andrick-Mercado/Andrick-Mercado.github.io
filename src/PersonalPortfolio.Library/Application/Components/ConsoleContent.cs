using System.Text;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Domain.Mappers;

namespace PersonalPortfolio.Library.Application.Components;

/// <summary>One tile of the console, the panel it opens and the picture behind both.</summary>
public sealed record ConsoleItem
{
    /// <summary>Selects the item from the address: <c>card/projects/#gravity</c>.</summary>
    public required string Id { get; init; }

    public required string Title { get; init; }
    public string Meta { get; init; }
    public string Body { get; init; }
    public IReadOnlyList<string> Tags { get; init; } = [];

    /// <summary>Shown on the tile instead of a picture.</summary>
    public string TileLabel { get; init; }

    /// <summary>Name of the tile for screen readers and voice control: has to contain the text on it.</summary>
    public string Label => string.IsNullOrEmpty(TileLabel) ? Title : $"{TileLabel}: {Title}";

    public string ImageUrl { get; init; }
    public string VideoUrl { get; init; }

    /// <summary><c>portrait</c>, <c>portrait far</c>, or null for a picture that fills the screen.</summary>
    public string BackdropClass { get; init; }

    public IReadOnlyList<ConsoleLink> Links { get; init; } = [];
}

/// <param name="IsCaseStudy">Opened by pressing the tile a second time, or Enter.</param>
public sealed record ConsoleLink(string Text, string Url, bool IsCaseStudy = false)
{
    public bool IsExternal => Url.StartsWith("http", StringComparison.OrdinalIgnoreCase);
}

/// <summary>A row of tiles. A page with several rows shows the one whose tab is selected.</summary>
public sealed record ConsoleRow(string Tab, string Label, IReadOnlyList<ConsoleItem> Items);

/// <param name="Id">Matches <see cref="ConsoleRow.Tab" />.</param>
public sealed record ConsoleTab(string Id, string Label, string Url);

/// <summary>Turns websiteData.json into the tabs, tiles and panels of the console.</summary>
public static class ConsoleContent
{
    public const string HomeTab = "home";
    public const string CareerTab = "career";

    public static IEnumerable<ConsoleTab> Tabs(WebsiteData data)
    {
        yield return new ConsoleTab(HomeTab, "Home", "/");

        foreach (var page in Projects(data))
        foreach (var group in page.Groups)
            yield return new ConsoleTab(GetId(group), group, $"{RouteMapper.GetAllCardsRoute(page.Endpoint)}#{GetId(group)}");

        if (Career(data).FirstOrDefault() is { } career)
            yield return new ConsoleTab(CareerTab, "Career", RouteMapper.GetAllCardsRoute(career.Endpoint));
    }

    public static ConsoleRow HomeRow(WebsiteData data, PersonalInformation person)
    {
        var profile = new ConsoleItem
        {
            Id = "about",
            Title = person.Person.FullName,
            Meta = data.MainPage.Location,
            Body = data.MainPage.Tagline,
            Tags = data.MainPage.Highlights,
            ImageUrl = data.MainPage.ImageRoute,
            BackdropClass = "portrait",
            Links = ProfileLinks(data.MainPage, person.SocialMediaLinks).ToList()
        };
        var caseStudies = Projects(data)
            .SelectMany(page => page.Cards.Where(HasCaseStudy).Select(card => ForProject(page, card)));

        return new ConsoleRow(HomeTab, "Home", [profile, .. caseStudies]);
    }

    public static IReadOnlyList<ConsoleRow> ProjectRows(OtherPages page) => page.Groups
        .Select(group => new ConsoleRow(GetId(group), group,
            page.Cards.Where(card => card.Group == group).Select(card => ForProject(page, card)).ToList()))
        .ToList();

    /// <summary>Jobs and degrees share a row, whichever of their pages it is on.</summary>
    public static ConsoleRow CareerRow(WebsiteData data) => new(CareerTab, "Career", Career(data)
        .SelectMany(page => page.Cards)
        .Select(card => ForCareer(data.MainPage, card))
        .ToList());

    public static string GetId(Card card) =>
        string.IsNullOrEmpty(card.Slug) ? GetId(card.TileLabel ?? card.Title) : card.Slug;

    public static string GetId(string text)
    {
        var id = new StringBuilder();
        foreach (var character in text.ToLowerInvariant())
        {
            if (char.IsAsciiLetterOrDigit(character))
                id.Append(character);
            else if (id.Length > 0 && id[^1] != '-')
                id.Append('-');
        }

        return id.ToString().TrimEnd('-');
    }

    public static bool HasCaseStudy(Card card) =>
        card.BlogSections.Count > 0 && string.IsNullOrEmpty(card.Slug) is false;

    public static string GetSourceText(string url)
    {
        if (url.Contains("github.com", StringComparison.OrdinalIgnoreCase)) return "Source on GitHub";
        return url.Contains("itch.io", StringComparison.OrdinalIgnoreCase) ? "View on itch.io" : "Learn more";
    }

    private static IEnumerable<OtherPages> Projects(WebsiteData data) =>
        data.OtherPages.Where(page => page.PageFormat is CardType.Project).OrderBy(page => page.SortOrder);

    private static IEnumerable<OtherPages> Career(WebsiteData data) =>
        data.OtherPages.Where(page => page.PageFormat is not CardType.Project).OrderBy(page => page.SortOrder);

    private static ConsoleItem ForProject(OtherPages page, Card card)
    {
        var links = new List<ConsoleLink>();
        if (HasCaseStudy(card))
            links.Add(new ConsoleLink("Open case study", RouteMapper.GetProjectDetailRoute(page.Endpoint, card.Slug), true));
        if (string.IsNullOrEmpty(card.LearnMoreUrl) is false)
            links.Add(new ConsoleLink(GetSourceText(card.LearnMoreUrl), card.LearnMoreUrl));

        return new ConsoleItem
        {
            Id = GetId(card),
            Title = card.Title,
            Meta = JoinMeta(card.Subtitle, card.Period),
            Body = card.Body,
            Tags = card.Tags,
            ImageUrl = card.ImageUrl,
            VideoUrl = card.BlogSections.Select(section => section.VideoUrl).FirstOrDefault(url => string.IsNullOrEmpty(url) is false),
            Links = links
        };
    }

    private static ConsoleItem ForCareer(MainPage mainPage, Card card)
    {
        var hasImage = string.IsNullOrEmpty(card.ImageUrl) is false;
        var links = new List<ConsoleLink>();
        if (mainPage.Resume is not null)
            links.Add(new ConsoleLink("View resume", mainPage.Resume.LearnMoreUrl));
        if (string.IsNullOrEmpty(card.LearnMoreUrl) is false)
            links.Add(new ConsoleLink(GetSourceText(card.LearnMoreUrl), card.LearnMoreUrl));

        return new ConsoleItem
        {
            Id = GetId(card),
            Title = card.Title,
            Meta = JoinMeta(card.Subtitle, card.Period),
            Body = card.Body,
            Tags = card.Tags,
            TileLabel = card.TileLabel ?? card.Title,
            ImageUrl = hasImage ? card.ImageUrl : mainPage.ImageRoute,
            BackdropClass = hasImage ? null : "portrait far",
            Links = links
        };
    }

    private static string JoinMeta(params string[] parts) =>
        string.Join(" · ", parts.Where(part => string.IsNullOrEmpty(part) is false));

    private static IEnumerable<ConsoleLink> ProfileLinks(MainPage mainPage, SocialMediaLinks social)
    {
        if (mainPage.Resume is not null)
            yield return new ConsoleLink("View resume", mainPage.Resume.LearnMoreUrl);
        if (string.IsNullOrEmpty(social.Github) is false)
            yield return new ConsoleLink("GitHub", UriMapper.GetGitHubUri(social.Github));
        if (string.IsNullOrEmpty(social.LinkedIn) is false)
            yield return new ConsoleLink("LinkedIn", UriMapper.GetLinkedInUri(social.LinkedIn));
        if (string.IsNullOrEmpty(social.Itch) is false)
            yield return new ConsoleLink("itch.io", social.Itch);
        if (string.IsNullOrEmpty(social.Mail) is false)
            yield return new ConsoleLink(social.Mail, UriMapper.GetMailUri(social.Mail));
    }
}
