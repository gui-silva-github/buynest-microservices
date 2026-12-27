using System.Text.Json;
using Buynest.BuildingBlocks.Api;
using Buynest.SharedKernel.Exceptions;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;

namespace Buynest.UnitTests.BuildingBlocks;

public class ExceptionHandlingMiddlewareTests
{
    public static TheoryData<Exception, int, string> Cases => new()
    {
        { new NotFoundException("Produto", 1), 404, "not_found" },
        { new BusinessRuleException("invalid_price", "x"), 422, "invalid_price" },
        { new ConflictException("sku_in_use", "x"), 409, "sku_in_use" },
        { new DbUpdateConcurrencyException(), 409, "concurrency_conflict" },
        { UniqueViolation("IX_users_Email"), 409, "email_in_use" },
        { UniqueViolation("IX_outro"), 409, "duplicate_record" },
        { new DbUpdateException("x", new PostgresException("fk", "ERROR", "ERROR", "23503")), 500, "internal_error" },
        { new InvalidOperationException("segredo"), 500, "internal_error" }
    };

    [Theory]
    [MemberData(nameof(Cases))]
    public async Task Excecao_vira_o_formato_unico_de_erro(Exception exception, int status, string code)
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        var middleware = new ExceptionHandlingMiddleware(_ => throw exception, NullLogger<ExceptionHandlingMiddleware>.Instance,
            [new UniqueConstraintError("IX_users_Email", "email_in_use", "Este e-mail já está em uso.")]);

        await middleware.InvokeAsync(context);

        context.Response.Body.Position = 0;
        using var body = await JsonDocument.ParseAsync(context.Response.Body);
        Assert.Equal(status, context.Response.StatusCode);
        Assert.Equal(code, body.RootElement.GetProperty("code").GetString());
        Assert.False(string.IsNullOrEmpty(body.RootElement.GetProperty("traceId").GetString()));
        Assert.DoesNotContain("segredo", body.RootElement.GetRawText());
    }

    private static DbUpdateException UniqueViolation(string constraint) =>
        new("x", new PostgresException("dup", "ERROR", "ERROR", PostgresErrorCodes.UniqueViolation, constraintName: constraint));
}
