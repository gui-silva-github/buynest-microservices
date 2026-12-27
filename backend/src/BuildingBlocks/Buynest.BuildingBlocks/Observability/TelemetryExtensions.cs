using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using OpenTelemetry;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace Buynest.BuildingBlocks.Observability;

public static class TelemetryExtensions
{
    /// <summary>
    /// Rastreamento distribuído: HTTP de entrada, HTTP de saída e mensagens do MassTransit no mesmo trace, então um
    /// pedido é seguido por todos os serviços. Só exporta se OTEL_EXPORTER_OTLP_ENDPOINT estiver definido.
    /// </summary>
    public static WebApplicationBuilder AddTelemetry(this WebApplicationBuilder builder, string serviceName)
    {
        var telemetry = builder.Services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService($"buynest-{serviceName.ToLowerInvariant()}"))
            .WithTracing(tracing => tracing
                .AddAspNetCoreInstrumentation(o => o.Filter = context => !context.Request.Path.StartsWithSegments("/health"))
                .AddHttpClientInstrumentation()
                .AddSource("MassTransit"));

        if (!string.IsNullOrWhiteSpace(builder.Configuration["OTEL_EXPORTER_OTLP_ENDPOINT"]))
            telemetry.UseOtlpExporter();

        return builder;
    }
}
