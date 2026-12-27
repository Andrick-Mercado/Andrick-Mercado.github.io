namespace PersonalPortfolio.Library.Domain.Mappers;

// The trailing slash matters: GitHub Pages serves every prerendered route from a directory and
// answers the slashless form with a redirect.
public static class RouteMapper
{
    public static string GetAllCardsRoute(string endpoint)
    {
        return $"card/{endpoint}/";
    }

    public static string GetProjectDetailRoute(string pageEndpoint, string slug)
    {
        return $"card/{pageEndpoint}/{slug}/";
    }
}