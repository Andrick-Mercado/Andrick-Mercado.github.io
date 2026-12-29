using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using PersonalPortfolio.Library.Infrastructure;

namespace PersonalPortfolio.Library.Application.Components;

public partial class MainLayoutPage : IDisposable
{
    private string _name;
    private string _portrait;
    private string _focusedPath;
    private bool _isBrowsing;

    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;
    [Inject] private IJSRuntime JsRuntime { get; set; } = default!;
    [Inject] private NavigationManager Navigation { get; set; } = default!;
    [Inject] private ConsoleState State { get; set; } = default!;

    protected override async Task OnInitializedAsync()
    {
        State.Changed += OnStateChanged;
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _name = (await WebsiteRepo.GetPersonalInformation()).Person.FullName;
        _portrait = websiteData.MainPage.ImageRoute;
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
    }

    // Which tile is open concerns the tabs and the backdrop, which follow the state themselves.
    private void OnStateChanged()
    {
        if (_isBrowsing != State.IsBrowsing) StateHasChanged();
    }

    public void Dispose()
    {
        State.Changed -= OnStateChanged;
    }
}
