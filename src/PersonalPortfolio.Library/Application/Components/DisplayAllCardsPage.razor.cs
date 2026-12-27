using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Forms;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Extensions;

namespace PersonalPortfolio.Library.Application.Components;

public partial class DisplayAllCardsPage
{
    private OtherPages _currentPage;

    private bool _hasLoaded;
    private WebsiteData _websiteDatabaseData;
    private HashSet<string> _selectedTags = [];
    private List<string> _availableFilterTags = [];

    [Parameter] public string ClientRouteName { get; set; } = default!;
    [SupplyParameterFromQuery(Name = "tag")] private string[] TagQuery { get; set; }
    [Inject] private NavigationManager Navigation { get; set; } = default!;
    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;

    private string PageTitleText =>
        $"{_currentPage?.Title ?? ClientRouteName.FirstCharToUpper()} — {SeoConstants.SiteName}";

    private string PageDescription =>
        $"{_currentPage?.Title ?? ClientRouteName.FirstCharToUpper()} — portfolio of {SeoConstants.SiteName}, software engineer in San Diego, CA."
            .ToMetaDescription();

    protected override async Task OnParametersSetAsync()
    {
        _websiteDatabaseData ??= await WebsiteRepo.GetWebsiteData();
        _currentPage = _websiteDatabaseData.OtherPages
            .FirstOrDefault(x => string.Equals(x.Endpoint, ClientRouteName, StringComparison.OrdinalIgnoreCase));

        _hasLoaded = true;
        BuildFilterTags();
    }

    private void BuildFilterTags()
    {
        if (_currentPage?.PageFormat is not CardType.Project)
        {
            _availableFilterTags = [];
            return;
        }

        if (_currentPage.FilterTags is { Count: > 0 })
        {
            _availableFilterTags = _currentPage.FilterTags;
        }
        else
        {
            _availableFilterTags = _currentPage.Cards
                .SelectMany(c => c.Tags)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(t => t, StringComparer.OrdinalIgnoreCase)
                .ToList();
        }

        _selectedTags = _availableFilterTags.Intersect(TagQuery ?? [], StringComparer.OrdinalIgnoreCase).ToHashSet();
    }

    private static string GetExternalLinkText(string url)
    {
        if (url.Contains("github.com", StringComparison.OrdinalIgnoreCase)) return "View on GitHub";
        if (url.Contains("itch.io", StringComparison.OrdinalIgnoreCase)) return "View on itch.io";
        return "View Website";
    }

    private void ToggleTag(string tag)
    {
        if (!_selectedTags.Remove(tag))
            _selectedTags.Add(tag);

        SaveFilters();
    }

    private void ClearFilters()
    {
        _selectedTags.Clear();
        SaveFilters();
    }

    // Kept in the address so the filters survive opening a project and going back, and can be shared.
    private void SaveFilters() => Navigation.NavigateTo(
        Navigation.GetUriWithQueryParameters(new Dictionary<string, object> { ["tag"] = _selectedTags.ToArray() }),
        replace: true);

    private IReadOnlyList<Card> GetFilteredProjects()
    {
        if (_currentPage is null) return [];
        if (_selectedTags.Count == 0) return _currentPage.Cards;

        return _currentPage.Cards
            .Where(c => c.Tags.Any(t => _selectedTags.Contains(t)))
            .ToList();
    }

    private IEnumerable<IGrouping<string, Card>> GetCardsGroupedByCardName()
    {
        return _currentPage?.Cards.GroupBy(x => x.Name) ?? [];
    }
}