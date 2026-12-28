using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using MudBlazor.Services;
using PersonalPortfolio.Library.Application.Components;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;

namespace PersonalPortfolio.Prerender;

internal static class PrerenderServices
{
    /// <summary>What the app gets from the browser and from its own Program.cs, for rendering without a browser.</summary>
    public static IServiceCollection AddPrerendering(this IServiceCollection services, IWebsiteRepo repo) => services
        .AddLogging()
        .AddMudServices()
        .AddSingleton(repo)
        .AddScoped<ConsoleState>()
        .AddScoped<PageAddress>()
        .AddScoped<NavigationManager>(provider => provider.GetRequiredService<PageAddress>())
        .AddSingleton<INavigationInterception, NoBrowser>()
        .AddSingleton<IScrollToLocationHash, NoBrowser>()
        .AddSingleton<IJSRuntime, NoBrowser>();
}

/// <summary>The address of the page that is being rendered.</summary>
internal sealed class PageAddress : NavigationManager
{
    public void Set(string route) => Initialize(SeoConstants.Canonical(null), SeoConstants.Canonical(route));
}

/// <summary>Components use the browser only after they have rendered, which does not happen here, and when they are
/// disposed. This exception is the one they expect then: it is what they get when a browser has gone away.</summary>
internal sealed class NoBrowser : IJSRuntime, INavigationInterception, IScrollToLocationHash
{
    public ValueTask<T> InvokeAsync<T>(string identifier, object[] args) => throw NotAvailable(identifier);
    public ValueTask<T> InvokeAsync<T>(string identifier, CancellationToken token, object[] args) => throw NotAvailable(identifier);
    public Task EnableNavigationInterceptionAsync() => Task.CompletedTask;
    public Task RefreshScrollPositionForHash(string locationAbsolute) => Task.CompletedTask;

    private static JSDisconnectedException NotAvailable(string identifier) =>
        new($"'{identifier}' was called while prerendering. Call JavaScript from OnAfterRenderAsync.");
}
