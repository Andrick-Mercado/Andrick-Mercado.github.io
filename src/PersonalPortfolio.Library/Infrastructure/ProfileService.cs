using Blazored.LocalStorage;

namespace PersonalPortfolio.Library.Infrastructure;

public interface IProfileService
{
    Task<bool> ToggleDarkMode();
    Task<Preferences> GetPreferences();
}

public class ProfileService : IProfileService
{
    // Also read by the pre-paint script in wwwroot/index.html; keep both in sync.
    private const string PreferencesKey = nameof(Preferences);
    private readonly ILocalStorageService _localStorageService;
    private readonly ISyncLocalStorageService _syncLocalStorageService;

    public ProfileService(ILocalStorageService localStorageService, ISyncLocalStorageService syncLocalStorageService)
    {
        _syncLocalStorageService = syncLocalStorageService;
        _localStorageService = localStorageService;
    }

    public async Task<bool> ToggleDarkMode()
    {
        var preferences = await GetPreferences();
        var newPreferences = preferences with
        {
            DarkMode = !preferences.DarkMode
        };

        await _localStorageService.SetItemAsync(PreferencesKey, newPreferences);

        return newPreferences.DarkMode;
    }

    // Reads synchronously so the returned task is already complete: MainLayoutPage awaits it before its first
    // render, and a pending task would swap the prerendered page for the "Loading..." shell for a moment.
    public Task<Preferences> GetPreferences()
    {
        return Task.FromResult(_syncLocalStorageService.GetItem<Preferences>(PreferencesKey) ?? new Preferences());
    }
}

public record Preferences
{
    public bool DarkMode { get; init; }
}