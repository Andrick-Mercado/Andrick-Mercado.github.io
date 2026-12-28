using Microsoft.AspNetCore.Components;
using PersonalPortfolio.Library.Infrastructure;

namespace PersonalPortfolio.Library.Application.Components;

public partial class MainLayoutPage
{
    private string _name;
    private string _portrait;
    private List<ConsoleTab> _tabs = [];

    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;

    protected override async Task OnInitializedAsync()
    {
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _name = (await WebsiteRepo.GetPersonalInformation()).Person.FullName;
        _portrait = websiteData.MainPage.ImageRoute;
        _tabs = ConsoleContent.Tabs(websiteData).ToList();
    }
}
