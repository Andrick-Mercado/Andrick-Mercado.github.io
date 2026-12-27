using Microsoft.JSInterop;

namespace PersonalPortfolio.Library.Application.Components;

internal static class PrerenderExtensions
{
    /// <summary>react-snap runs the app and saves the page as it finds it: clips and the time must stay out of that.</summary>
    public static async Task<bool> IsPrerenderAsync(this IJSRuntime js) =>
        (await js.GetValueAsync<string>("navigator.userAgent")).Contains("ReactSnap");
}
