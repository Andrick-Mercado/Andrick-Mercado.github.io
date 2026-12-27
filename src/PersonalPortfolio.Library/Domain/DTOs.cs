using System.Text.Json.Serialization;

namespace PersonalPortfolio.Library.Domain;

public class WebsiteDatabaseData
{
    public PersonalInformation PersonalInformation { get; set; }
    public WebsiteData WebsiteData { get; set; }
}

public class PersonalInformation
{
    public Person Person { get; set; }
    public SocialMediaLinks SocialMediaLinks { get; set; }
}

public class Person
{
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string FullName { get; set; }
}

public class SocialMediaLinks
{
    public string LinkedIn { get; set; }
    public string Mail { get; set; }
    public string Twitter { get; set; }
    public string Github { get; set; }
    public string Itch { get; set; }
}

public class WebsiteData
{
    public MainPage MainPage { get; set; }
    public List<OtherPages> OtherPages { get; set; }
}

public class MainPage
{
    public string Name { get; set; }
    public string Title { get; set; }
    public string Headline { get; set; }
    public string Tagline { get; set; }
    public string Location { get; set; }
    public string ImageRoute { get; set; }

    public Icon Icon { get; set; }

    public List<string> Paragraphs { get; set; }
    public List<string> Highlights { get; set; } = [];
    public Card Resume { get; set; }
}

public class OtherPages
{
    public int SortOrder { get; set; }
    public string Title { get; set; }
    public string Endpoint { get; set; }

    public CardType PageFormat { get; set; }

    public Icon Icon { get; set; }

    public List<Card> Cards { get; set; }

    /// <summary>Tabs that a project page is split into, in display order.</summary>
    public List<string> Groups { get; set; } = [];
}

public class Card
{
    public string Name { get; set; }
    public string Title { get; set; }

    /// <summary>The tab a project is listed under: one of <see cref="OtherPages.Groups" />.</summary>
    public string Group { get; set; }

    /// <summary>Text on the tile of a job or degree, which has no picture of its own.</summary>
    public string TileLabel { get; set; }

    public string Subtitle { get; set; }
    public string Period { get; set; }
    public string Body { get; set; }

    public Icon Icon { get; set; }

    public string ImageUrl { get; set; }

    /// <summary>Path to an MP4 clip. A smaller WebM sibling is offered alongside it.</summary>
    public string VideoUrl { get; set; }

    /// <summary>Still frame shown before the clip is played.</summary>
    public string PosterUrl { get; set; }

    public string EmbedUrl { get; set; }
    public string DownloadUrl { get; set; }
    public string LearnMoreUrl { get; set; }
    public string Slug { get; set; }
    public List<string> Tags { get; set; } = [];
    public List<BlogSection> BlogSections { get; set; } = [];
}

public class BlogSection
{
    public string Title { get; set; }
    public string Body { get; set; }
    public string ImageUrl { get; set; }

    /// <summary>Path to an MP4 clip. A smaller WebM sibling is offered alongside it.</summary>
    public string VideoUrl { get; set; }

    /// <summary>Still frame shown before the clip is played.</summary>
    public string PosterUrl { get; set; }

    public string ImageCaption { get; set; }
    public string EmbedUrl { get; set; }

    public BlogSectionType SectionType { get; set; }
}

[JsonConverter(typeof(JsonStringEnumConverter<BlogSectionType>))]
public enum BlogSectionType
{
    Text,
    Image,
    TextWithImage,
    ExternalIframe
}

#region Enums

[JsonConverter(typeof(JsonStringEnumConverter<CardType>))]
public enum CardType
{
    Experience,
    Education,
    Project
}

[JsonConverter(typeof(JsonStringEnumConverter<Icon>))]
public enum Icon
{
    AccountCircle,
    Lightbulb,
    Construction,
    AutoGraph,
    InsertDriveFile,
    Work,
    School,
    Code,
    SportsEsports,
    Cloud,
    Storage,
    Groups,
    Terminal,
    Web,
    RocketLaunch,
    EditNote,
    ViewInAr,
    Rocket,
    Psychology,
    BugReport,
    Flutter,
    Terrain,
    Waves,
    AccountBalance,
    Lock,
    VolunteerActivism,
    Visibility,
    Hub,
    Extension,
    GridOn
}

#endregion