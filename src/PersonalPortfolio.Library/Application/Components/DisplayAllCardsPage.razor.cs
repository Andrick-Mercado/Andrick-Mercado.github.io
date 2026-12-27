using Microsoft.AspNetCore.Components;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Extensions;

namespace PersonalPortfolio.Library.Application.Components;

public partial class DisplayAllCardsPage
{
    private bool _hasLoaded;
    private OtherPages _currentPage;
    private IReadOnlyList<ConsoleRow> _rows = [];
    private string _initialItem;

    [Parameter] public string ClientRouteName { get; set; } = default!;
    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;

    private string PageTitleText => $"{_currentPage.Title} — {SeoConstants.SiteName}";

    private string PageDescription => (_currentPage.PageFormat switch
    {
        CardType.Experience =>
            $"Work experience of {SeoConstants.SiteName}: {JoinWithAnd(_currentPage.Cards.Select(DescribePosition))}. Skills: {string.Join(", ", _currentPage.Cards.SelectMany(c => c.Tags).Distinct())}.",
        CardType.Education =>
            $"Education of {SeoConstants.SiteName}: {JoinWithAnd(_currentPage.Cards.Select(DescribePosition))}. {_currentPage.Cards.FirstOrDefault()?.Body}",
        CardType.Project =>
            $"{_currentPage.Cards.Count} projects by {SeoConstants.SiteName}, including {JoinWithAnd(_currentPage.Cards.Where(c => string.IsNullOrEmpty(c.Slug) is false).Take(3).Select(c => c.Title))}. {JoinWithAnd(_currentPage.Groups)}.",
        _ => $"{_currentPage.Title} of {SeoConstants.SiteName}."
    }).ToMetaDescription();

    // Subtitles read "Organization · City"; the city would only use up the snippet.
    private static string DescribePosition(Card card) =>
        $"{card.Title} at {card.Subtitle?.Split(" · ")[0]}";

    private static string JoinWithAnd(IEnumerable<string> values)
    {
        var items = values.ToList();
        return items.Count < 2 ? string.Concat(items) : $"{string.Join(", ", items[..^1])} and {items[^1]}";
    }

    protected override async Task OnParametersSetAsync()
    {
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _currentPage = websiteData.OtherPages
            .FirstOrDefault(x => string.Equals(x.Endpoint, ClientRouteName, StringComparison.OrdinalIgnoreCase));
        _hasLoaded = true;
        if (_currentPage is null) return;

        var isProjects = _currentPage.PageFormat is CardType.Project;
        _rows = isProjects ? ConsoleContent.ProjectRows(_currentPage) : [ConsoleContent.CareerRow(websiteData)];
        _initialItem = isProjects ? null : ConsoleContent.GetId(_currentPage.Cards[0]);
    }
}
