using Microsoft.AspNetCore.Components;
using MudBlazor;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Domain.Mappers;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Extensions;

namespace PersonalPortfolio.Library.Application.Components;

public partial class ProjectDetailPage
{
    private Card _project;
    private OtherPages _parentPage;
    private bool _hasLoaded;

    [Parameter] public string PageEndpoint { get; set; } = default!;
    [Parameter] public string Slug { get; set; } = default!;
    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;
    [Inject] private NavigationManager Navigation { get; set; } = default!;
    [Inject] private ConsoleState State { get; set; } = default!;

    /// <summary>The tile it was opened from, on the home page or in the project list.</summary>
    private string BackUrl => State.LastTile?.EndsWith($"#{_project.Slug}") is true
        ? State.LastTile
        : $"{RouteMapper.GetAllCardsRoute(_parentPage.Endpoint)}#{_project.Slug}";

    // The subtitle ("Unity · 3D Multiplayer") says what a name like "SpaceCraft" does not, but only
    // helps while the whole title still fits a search result.
    private string PageTitleText
    {
        get
        {
            var title = $"{_project.Title} — {_project.Subtitle} | {SeoConstants.SiteName}";
            return string.IsNullOrEmpty(_project.Subtitle) || title.Length > 65
                ? $"{_project.Title} — {SeoConstants.SiteName}"
                : title;
        }
    }

    private string PageDescription
    {
        get
        {
            if (string.IsNullOrWhiteSpace(_project.Body))
                return $"{_project.Title} — a project by {SeoConstants.SiteName}.";

            return (_project.Body.Contains(_project.Title, StringComparison.OrdinalIgnoreCase)
                ? _project.Body
                : $"{_project.Title}: {_project.Body}").ToMetaDescription();
        }
    }

    protected override async Task OnParametersSetAsync()
    {
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _parentPage = websiteData?.OtherPages
            .FirstOrDefault(x => string.Equals(x.Endpoint, PageEndpoint, StringComparison.OrdinalIgnoreCase) && x.PageFormat == CardType.Project);
        _project = _parentPage?.Cards
            .FirstOrDefault(c => string.Equals(c.Slug, Slug, StringComparison.OrdinalIgnoreCase));

        _hasLoaded = true;
        if (_project is not null)
            State.ShowPage(ConsoleContent.GetId(_project.Group ?? string.Empty), new Backdrop(_project.ImageUrl));
        StateHasChanged();
    }

    // Normalize common external URLs (e.g. convert YouTube watch links to embed links)
    public string GetEmbedUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return url;

        var trimmed = url.Trim();

        // If already an embed url, return as-is
        if (trimmed.Contains("/embed/", StringComparison.OrdinalIgnoreCase))
            return trimmed;

        // YouTube short link: https://youtu.be/{id}
        if (trimmed.Contains("youtu.be/", StringComparison.OrdinalIgnoreCase))
        {
            try
            {
                var parts = trimmed.Split('/');
                var last = parts.LastOrDefault();
                if (string.IsNullOrEmpty(last) is false)
                {
                    var id = last.Split('?')[0];
                    return $"https://www.youtube.com/embed/{id}";
                }
            }
            catch
            {
                // fall through
            }
        }

        // Standard YouTube link: https://www.youtube.com/watch?v={id}
        if (trimmed.Contains("watch?v=", StringComparison.OrdinalIgnoreCase))
        {
            var idx = trimmed.IndexOf("watch?v=", StringComparison.OrdinalIgnoreCase);
            var idPart = trimmed.Substring(idx + "watch?v=".Length);
            var amp = idPart.IndexOf('&');
            var id = amp >= 0 ? idPart.Substring(0, amp) : idPart;
            if (!string.IsNullOrEmpty(id))
                return $"https://www.youtube.com/embed/{id}";
        }

        // Default: return original url
        return trimmed;
    }

    private static bool HasMedia(string imageUrl, string videoUrl)
        => string.IsNullOrEmpty(imageUrl) is false || string.IsNullOrEmpty(videoUrl) is false;

    // The JSON stores "no caption" as an empty string, which would leave the media without a name.
    private string GetMediaAlt(BlogSection section)
        => string.IsNullOrEmpty(section.ImageCaption) ? $"{_project.Title}: {section.Title}" : section.ImageCaption;

    // Every embed here is a multi-megabyte third-party page, so the placeholder has to say
    // what is about to be loaded rather than showing a generic spinner.
    private static bool IsYouTube(string url)
        => url?.Contains("youtube", StringComparison.OrdinalIgnoreCase) ?? false;

    private static bool IsItch(string url)
        => url?.Contains("itch.io", StringComparison.OrdinalIgnoreCase) ?? false;

    private static bool IsLocalDocument(string url)
        => string.IsNullOrEmpty(url) is false
           && url.StartsWith("http", StringComparison.OrdinalIgnoreCase) is false;

    private static string GetEmbedIcon(string url)
    {
        if (IsYouTube(url)) return Icons.Material.Filled.PlayArrow;
        if (IsItch(url)) return Icons.Material.Filled.SportsEsports;
        return IsLocalDocument(url) ? Icons.Material.Filled.AutoGraph : Icons.Material.Filled.OpenInNew;
    }

    private static string GetEmbedActionText(string url)
    {
        if (IsYouTube(url)) return "Play video";
        if (IsItch(url)) return "Launch game";
        return IsLocalDocument(url) ? "Show graphs" : "Load embed";
    }

    private static string GetEmbedDescription(string url)
    {
        if (IsYouTube(url)) return "Loaded from YouTube once you ask for it.";
        if (IsItch(url)) return "Playable build hosted on itch.io.";
        return IsLocalDocument(url)
            ? "Interactive charts of time spent on each level."
            : "Loaded from an external site once you ask for it.";
    }

    private static string GetEmbedOpenUrl(string url) => string.IsNullOrEmpty(url) ? null : url;
}