using Microsoft.Extensions.DependencyInjection;
using PersonalPortfolio.Library.Application.Components;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Repo;

namespace PersonalPortfolio.Library;

public static class DependencyInjection
{
    public static IServiceCollection AddBlazorLibrary(this IServiceCollection services)
    {
        services.AddSingleton<IDatabaseService, WebDatabaseService>();
        services.AddSingleton<IWebsiteRepo, WebsiteRepo>();
        services.AddSingleton<ConsoleState>();

        return services;
    }
}