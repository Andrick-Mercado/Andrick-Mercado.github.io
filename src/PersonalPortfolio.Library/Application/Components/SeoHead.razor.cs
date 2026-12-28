using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using PersonalPortfolio.Library.Domain;

namespace PersonalPortfolio.Library.Application.Components;

/// <summary>
/// Title, meta description, canonical link, social tags, and structured data of one page.
/// </summary>
public partial class SeoHead
{
    [Parameter, EditorRequired] public string Title { get; set; }
    [Parameter] public string Description { get; set; }

    /// <summary>Absolute canonical URL.</summary>
    [Parameter] public string Url { get; set; }

    [Parameter] public string OgType { get; set; } = "website";
    [Parameter] public string Image { get; set; } = SeoConstants.DefaultShareImage;
    [Parameter] public string ImageAlt { get; set; } = SeoConstants.SiteName;
    [Parameter] public JsonObject JsonLd { get; set; }

    /// <summary>Keeps the page out of search results and leaves out everything but the title.</summary>
    [Parameter] public bool NoIndex { get; set; }

    // Razor rejects <script> elements inside components. The default JSON encoder escapes
    // '<', '>' and '&', so the payload cannot close the element early.
    private MarkupString JsonLdMarkup => new(JsonLd is null
        ? string.Empty
        : $"<script type=\"application/ld+json\">{JsonLd.ToJsonString()}</script>");
}
