using Blazored.LocalStorage;

namespace PersonalPortfolio.Library.Infrastructure;

public interface IProfileService
{
    /// <summary>Flips the theme that is currently on screen and stores the result as an explicit choice.</summary>
    Task<bool> ToggleDarkMode(bool isDarkMode);
    Task<Preferences> GetPreferences();
}

public class ProfileService : IProfileService
{
    // Also read by the pre-paint script in wwwroot/index.html; keep both in sync.
    private const string PreferencesKey = nameof(Preferences);
    private readonly ILocalStorageService _localStorageService;

    public ProfileService(ILocalStorageService localStorageService)
    {
        _localStorageService = localStorageService;
    }

    public async Task<bool> ToggleDarkMode(bool isDarkMode)
    {
        var preferences = await GetPreferences();
        var newPreferences = preferences with
        {
            DarkMode = !isDarkMode
        };

        await _localStorageService.SetItemAsync(PreferencesKey, newPreferences);

        return newPreferences.DarkMode;
    }

    public async Task<Preferences> GetPreferences()
    {
        return await _localStorageService.GetItemAsync<Preferences>(PreferencesKey) ?? new Preferences();
    }
}

public record Preferences
{
    public bool DarkMode { get; init; }
}