using MudBlazor;

namespace PersonalPortfolio.Library.Domain;

/// <summary>
/// Palette of the MudBlazor components (embeds, media, buttons). The site is dark only.
/// The console around them is styled in wwwroot/css/console.css, which uses the same colors.
/// </summary>
public static class ThemeManager
{
    private static readonly string[] TextFonts = ["Red Hat Text", "system-ui", "sans-serif"];

    public static readonly MudTheme Theme = new()
    {
        PaletteDark = new PaletteDark
        {
            Primary = "#F6F3EC",
            PrimaryContrastText = "#0B0D0C",
            Secondary = "#C3C6BF",
            Background = "#070908",
            Surface = "#121614",
            TextPrimary = "#F6F3EC",
            TextSecondary = "#C3C6BF"
        },
        Typography = new Typography
        {
            Default = new DefaultTypography { FontFamily = TextFonts, FontSize = "1rem" },
            Button = new ButtonTypography { FontFamily = TextFonts, FontSize = "1rem", FontWeight = "600", TextTransform = "none", LetterSpacing = "normal" }
        },
        LayoutProperties = new LayoutProperties { DefaultBorderRadius = "18px" }
    };
}
