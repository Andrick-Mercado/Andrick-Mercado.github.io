using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;

namespace PersonalPortfolio.Library.Application.Components;

public partial class MainLayoutPage
{
    protected override async Task OnInitializedAsync()
    {
        // The pre-paint script in index.html has already resolved the stored preference or, on a first
        // visit, the system one. Read synchronously so the first render is not held up.
        IsDarkCurrentTheme = JsRuntime is IJSInProcessRuntime js
                             && js.Invoke<bool>("document.documentElement.classList.contains", ThemeManager.PreloadDarkClass);

        _websiteDatabaseData = await WebsiteRepo.GetWebsiteData();
        _configurations = await WebsiteRepo.GetConfigurations();
        _personalInformation = await WebsiteRepo.GetPersonalInformation();
        _mainPage = _websiteDatabaseData.MainPage;

        _hasLoaded = true;
        StateHasChanged();
    }

    /// <summary>
    /// The pre-paint script in index.html forces the dark palette on the prerendered markup while the app boots.
    /// Once the real theme provider has rendered the resolved preference it has to be released, otherwise its
    /// higher specificity would keep the app dark after the user switches back to light mode.
    /// </summary>
    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (_hasLoaded && _hasReleasedPreloadTheme is false)
        {
            _hasReleasedPreloadTheme = true;
            await JsRuntime.InvokeVoidAsync("document.documentElement.classList.remove", ThemeManager.PreloadDarkClass);
        }

        await MoveFocusAfterNavigationAsync();
    }

    /// <summary>
    /// Client-side navigation leaves focus on the link that was clicked, so a screen reader never hears that the
    /// page changed. Focus moves to the new heading instead, except on the initial load.
    /// </summary>
    private async Task MoveFocusAfterNavigationAsync()
    {
        var path = new Uri(Navigation.Uri).AbsolutePath.TrimEnd('/');
        var hasNavigated = _focusedPath is not null && _focusedPath != path;
        _focusedPath = path;

        if (hasNavigated)
            await JsRuntime.InvokeVoidAsync("focusPageStart");
    }

    private void DrawerToggle()
    {
        _drawerOpen = !_drawerOpen;
    }

    private async Task ChangeThemeAsync()
    {
        IsDarkCurrentTheme = await ProfileService.ToggleDarkMode(IsDarkCurrentTheme);
        StateHasChanged();
    }

    #region Private fields

    private MudTheme _currentTheme => ThemeManager.GetMudTheme(_configurations?.WebsiteTheme ?? WebsiteTheme.Blue);
    private MudTheme _preloadDarkTheme => ThemeManager.GetPreloadDarkTheme(_configurations?.WebsiteTheme ?? WebsiteTheme.Blue);
    // The live app applies the real theme itself, so only react-snap needs the scoped copy.
    private bool _isPrerendering => JsRuntime is IJSInProcessRuntime js
                                    && js.GetValue<string>("navigator.userAgent").Contains("ReactSnap");
    private bool _hasLoaded;
    private bool _hasReleasedPreloadTheme;
    private WebsiteData _websiteDatabaseData;
    private PersonalInformation _personalInformation;
    private Configurations _configurations;
    private MainPage _mainPage;
    private string _focusedPath;
    private bool _drawerOpen = true;

    #endregion

    #region Public fields

    public MudTheme CurrentTheme => _currentTheme;

    public bool IsDarkCurrentTheme { get; private set; }

    #endregion

    #region Injected services

    [Inject] public IProfileService ProfileService { get; set; } = default!;
    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;
    [Inject] private IJSRuntime JsRuntime { get; set; } = default!;
    [Inject] private NavigationManager Navigation { get; set; } = default!;

    #endregion
}