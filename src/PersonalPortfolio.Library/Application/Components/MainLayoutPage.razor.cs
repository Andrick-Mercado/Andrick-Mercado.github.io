using System.Globalization;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;
using PersonalPortfolio.Library.Infrastructure;

namespace PersonalPortfolio.Library.Application.Components;

public partial class MainLayoutPage : IDisposable
{
    private static readonly TimeZoneInfo SanDiego = TimeZoneInfo.FindSystemTimeZoneById("America/Los_Angeles");

    private string _name;
    private string _portrait;
    private List<ConsoleTab> _tabs = [];
    private string _focusedPath;
    private string _shownTab;
    private string _time;
    private Timer _clock;

    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;
    [Inject] private IJSRuntime JsRuntime { get; set; } = default!;
    [Inject] private NavigationManager Navigation { get; set; } = default!;
    [Inject] private IScrollManager Scroll { get; set; } = default!;
    [Inject] private ConsoleState State { get; set; } = default!;

    protected override async Task OnInitializedAsync()
    {
        State.Changed += StateHasChanged;
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _name = (await WebsiteRepo.GetPersonalInformation()).Person.FullName;
        _portrait = websiteData.MainPage.ImageRoute;
        _tabs = ConsoleContent.Tabs(websiteData).ToList();
    }

    /// <summary>
    /// Client-side navigation leaves focus on the link that was clicked, so a screen reader never hears that the
    /// page changed. Focus moves to the new heading instead, except on the initial load.
    /// </summary>
    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        var path = new Uri(Navigation.Uri).AbsolutePath.TrimEnd('/');
        var hasNavigated = _focusedPath is not null && _focusedPath != path;
        _focusedPath = path;
        if (hasNavigated)
            await JsRuntime.InvokeVoidAsync("focusPageStart");

        // Not on a case study, which may be scrolled down.
        if (State.IsBrowsing && _shownTab != State.Tab)
        {
            _shownTab = State.Tab;
            await Scroll.ScrollIntoViewAsync(".tabs [aria-current]", ScrollBehavior.Auto);
        }

        if (firstRender && await JsRuntime.IsPrerenderAsync() is false)
            _clock = new Timer(_ => InvokeAsync(ShowTime), null, 0, 15000);
    }

    private void ShowTime()
    {
        _time = TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, SanDiego).ToString("h:mm tt", CultureInfo.InvariantCulture);
        StateHasChanged();
    }

    private void StepTab(int step)
    {
        var next = _tabs[(_tabs.FindIndex(tab => tab.Id == State.Tab) + step + _tabs.Count) % _tabs.Count];
        Navigation.NavigateTo(next.Url);
        State.PressTab(next.Id);
    }

    public void Dispose()
    {
        State.Changed -= StateHasChanged;
        _clock?.Dispose();
    }
}
