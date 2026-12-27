using Buynest.Payment.Api.Providers;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Buynest.UnitTests.Payment;

public class ProviderRegistrationTests
{
    /// <summary>Prazos incoerentes (total menor que o de cada tentativa) só apareceriam ao subir o serviço.</summary>
    [Fact]
    public void Prazos_do_simulador_passam_na_validacao_de_subida()
    {
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["PaymentGateway:Provider"] = "Fake";
        builder.Configuration["PaymentGateway:BaseUrl"] = "http://localhost/";
        builder.AddPaymentProvider();
        using var app = builder.Build();

        app.Services.GetRequiredService<IStartupValidator>().Validate();
    }
}
