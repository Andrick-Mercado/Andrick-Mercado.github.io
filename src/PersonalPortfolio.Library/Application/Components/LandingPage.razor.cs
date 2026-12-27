using Microsoft.AspNetCore.Components;
using PersonalPortfolio.Library.Domain;
using PersonalPortfolio.Library.Infrastructure;
using PersonalPortfolio.Library.Infrastructure.Extensions;

namespace PersonalPortfolio.Library.Application.Components;

public partial class LandingPage
{
    private ConsoleRow _row;
    private MainPage _mainPage;
    private PersonalInformation _personalInformation;

    private string PageTitleText => $"{_personalInformation.Person.FullName} — Software Engineer";

    private string PageDescription =>
        $"Portfolio of {_personalInformation.Person.FullName} — {_mainPage.Tagline} {_mainPage.Location}.".ToMetaDescription();

    [Inject] private IWebsiteRepo WebsiteRepo { get; set; } = default!;

    protected override async Task OnInitializedAsync()
    {
        var websiteData = await WebsiteRepo.GetWebsiteData();
        _personalInformation = await WebsiteRepo.GetPersonalInformation();
        _mainPage = websiteData.MainPage;
        _row = ConsoleContent.HomeRow(websiteData, _personalInformation);
    }
}
