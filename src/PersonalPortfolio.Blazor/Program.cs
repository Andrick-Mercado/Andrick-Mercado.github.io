using PersonalPortfolio.Blazor;
using PersonalPortfolio.Library;
using PersonalPortfolio.Library.Infrastructure;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using MudBlazor.Services;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");

builder.Services.AddMudServices();

builder.Services.AddBlazorLibrary();

var app = builder.Build();
// Loaded before the first render, which replaces the complete prerendered page.
await app.Services.GetRequiredService<IWebsiteRepo>().EnsureInitializedAsync();
await app.RunAsync();