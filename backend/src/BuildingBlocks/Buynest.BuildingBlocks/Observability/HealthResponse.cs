using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Buynest.BuildingBlocks.Observability;

public static class HealthResponse
{
    /// <summary>Diz QUAL dependência falhou, sem expor mensagem de exceção (o endpoint é anônimo).</summary>
    public static Task WriteAsync(HttpContext context, HealthReport report) =>
        context.Response.WriteAsJsonAsync(new
        {
            status = report.Status.ToString(),
            checks = report.Entries.ToDictionary(e => e.Key, e => e.Value.Status.ToString())
        });
}
