using MudBlazor;

namespace PersonalPortfolio.Library.Domain;

/// <summary>
/// Colors and type scale of the site, which is dark only. What MudBlazor's components and theme cannot express
/// (backdrop, tile row, panel layout) is in wwwroot/css/console.css.
/// </summary>
public static class ThemeManager
{
    private static readonly string[] DisplayFonts = ["Red Hat Display", "system-ui", "sans-serif"];
    private static readonly string[] TextFonts = ["Red Hat Text", "system-ui", "sans-serif"];

    public static readonly MudTheme Theme = new()
    {
        PaletteDark = new PaletteDark
        {
            Primary = "#F6F3EC",
            PrimaryContrastText = "#0B0D0C",
            Secondary = "#C3C6BF",
            Tertiary = "#1F5A48",
            Background = "#070908",
            Surface = "#121614",
            AppbarBackground = "#00000000",
            AppbarText = "#F6F3EC",
            TextPrimary = "#F6F3EC",
            TextSecondary = "#C3C6BF",
            ActionDefault = "#F6F3EC"
        },
        Typography = new Typography
        {
            Default = new DefaultTypography { FontFamily = TextFonts, FontSize = "1rem", LineHeight = "1.55", LetterSpacing = "normal" },
            // Title of a panel, of a panel with a long title, and of a case study.
            H1 = new H1Typography { FontFamily = DisplayFonts, FontWeight = "800", FontSize = "clamp(38px, 6.4vw, 84px)", LineHeight = "1.05", LetterSpacing = "-.025em" },
            H2 = new H2Typography { FontFamily = DisplayFonts, FontWeight = "800", FontSize = "clamp(30px, 4.6vw, 60px)", LineHeight = "1.05", LetterSpacing = "-.025em" },
            H3 = new H3Typography { FontFamily = DisplayFonts, FontWeight = "800", FontSize = "clamp(36px, 6vw, 76px)", LineHeight = "1.05", LetterSpacing = "-.02em" },
            // Section of a case study, text on a tile, clock.
            H4 = new H4Typography { FontFamily = DisplayFonts, FontWeight = "700", FontSize = "28px", LineHeight = "1.05", LetterSpacing = "normal" },
            H5 = new H5Typography { FontFamily = DisplayFonts, FontWeight = "800", FontSize = "17px", LineHeight = "1.1", LetterSpacing = "normal" },
            H6 = new H6Typography { FontFamily = DisplayFonts, FontWeight = "500", FontSize = "18px", LineHeight = "normal", LetterSpacing = "normal" },
            Subtitle1 = new Subtitle1Typography { FontFamily = TextFonts, FontWeight = "400", FontSize = "clamp(16px, 1.35vw, 19px)", LineHeight = "1.55", LetterSpacing = "normal" },
            Subtitle2 = new Subtitle2Typography { FontFamily = TextFonts, FontWeight = "500", FontSize = "1rem", LineHeight = "1.55", LetterSpacing = "normal" },
            Body1 = new Body1Typography { FontFamily = TextFonts, FontWeight = "400", FontSize = "1rem", LineHeight = "1.55", LetterSpacing = "normal" },
            Body2 = new Body2Typography { FontFamily = TextFonts, FontWeight = "400", FontSize = "15px", LineHeight = "1.55", LetterSpacing = "normal" },
            Caption = new CaptionTypography { FontFamily = TextFonts, FontWeight = "400", FontSize = "14px", LineHeight = "1.55", LetterSpacing = "normal" },
            Button = new ButtonTypography { FontFamily = TextFonts, FontWeight = "600", FontSize = "1rem", LineHeight = "1.55", LetterSpacing = "normal", TextTransform = "none" }
        },
        LayoutProperties = new LayoutProperties { DefaultBorderRadius = "18px" }
    };
}
