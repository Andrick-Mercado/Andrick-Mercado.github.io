namespace PersonalPortfolio.Library.Application.Components;

/// <param name="Class"><c>portrait</c>, <c>portrait far</c>, or null for a picture that fills the screen.</param>
/// <param name="VideoUrl">Clip that takes over from the picture after a moment.</param>
public sealed record Backdrop(string ImageUrl, string Class = null, string VideoUrl = null);

/// <summary>What the open page tells the layout around it: which tab is lit and what is behind the text.</summary>
public sealed class ConsoleState
{
    public event Action Changed;

    /// <summary>A tab was pressed. Blazor reports no location change when only the '#' part of the address changes.</summary>
    public event Action<string> TabPressed;

    public string Tab { get; private set; }
    public Backdrop Backdrop { get; private set; }

    /// <summary>True while tiles are on screen, where the arrow keys browse. Other pages scroll.</summary>
    public bool IsBrowsing { get; private set; }

    /// <summary>Address of the tile that was open last, which a case study leads back to.</summary>
    public string LastTile { get; private set; }

    public void ShowTile(string tab, Backdrop backdrop, string url)
    {
        LastTile = url;
        Show(tab, backdrop, isBrowsing: true);
    }

    public void PressTab(string id) => TabPressed?.Invoke(id);

    public void ShowPage(string tab, Backdrop backdrop) => Show(tab, backdrop, isBrowsing: false);

    private void Show(string tab, Backdrop backdrop, bool isBrowsing)
    {
        if ((Tab, Backdrop, IsBrowsing) == (tab, backdrop, isBrowsing)) return;
        (Tab, Backdrop, IsBrowsing) = (tab, backdrop, isBrowsing);
        Changed?.Invoke();
    }
}
