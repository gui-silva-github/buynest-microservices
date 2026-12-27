using Buynest.BuildingBlocks.Auth;
using Buynest.Identity.Api.Domain;
using Buynest.Identity.Api.Persistence;
using Buynest.Identity.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class SessionTests(PostgresFixture postgres)
{
    private string _database = null!;

    /// <summary>Executa uma "requisição" com o cookie dado e devolve o resultado e o novo cookie.</summary>
    private async Task<(T Result, string? Cookie, string Header)> RequestAsync<T>(string? cookie, Func<SessionService, HttpContext, Task<T>> action)
    {
        await using var db = PostgresFixture.Open<IdentityDbContext>(_database, TestTenant.None);
        var http = new DefaultHttpContext();
        if (cookie is not null) http.Request.Headers.Cookie = $"{SessionService.CookieName}={cookie}";
        var result = await action(new SessionService(db, Options.Create(new RefreshSessionOptions()), NullLogger<SessionService>.Instance), http);
        var header = http.Response.Headers.SetCookie.ToString();
        var value = header.Split(';')[0].Split('=').ElementAtOrDefault(1);
        return (result, string.IsNullOrEmpty(value) ? null : value, header);
    }

    private Task<(User? Result, string? Cookie, string Header)> RenewAsync(string? cookie) =>
        RequestAsync(cookie, (s, http) => s.RenewAsync(http, default));

    private async Task<string> LoginAsync()
    {
        _database = await postgres.NewMigratedDatabaseAsync<IdentityDbContext>();
        var tenant = Tenant.Create("Loja");
        var user = User.Create(tenant.Id, "Ana", "ana@x.com", Roles.Admin);
        user.SetPasswordHash("x");
        await using (var db = PostgresFixture.Open<IdentityDbContext>(_database, TestTenant.None))
        {
            db.AddRange(tenant, user);
            await db.SaveChangesAsync();
        }
        var login = await RequestAsync(null, async (s, http) => { await s.StartAsync(http, user, default); return true; });
        foreach (var attribute in new[] { "httponly", "secure", "samesite=strict", "path=/api/auth" })
            Assert.Contains(attribute, login.Header, StringComparison.OrdinalIgnoreCase);
        return login.Cookie!;
    }

    private async Task ExecuteAsync(string sql)
    {
        await using var db = PostgresFixture.Open<IdentityDbContext>(_database, TestTenant.None);
        await db.Database.ExecuteSqlRawAsync(sql);
    }

    [Fact]
    public async Task Renovar_troca_o_cookie_e_o_banco_nunca_guarda_o_valor()
    {
        var cookie = await LoginAsync();

        var renewed = await RenewAsync(cookie);

        Assert.NotNull(renewed.Result);
        Assert.NotEqual(cookie, renewed.Cookie);
        await using var db = PostgresFixture.Open<IdentityDbContext>(_database, TestTenant.None);
        Assert.DoesNotContain(await db.RefreshTokens.Select(t => t.TokenHash).ToListAsync(), h => h == cookie || h == renewed.Cookie);
    }

    [Fact]
    public async Task Cookie_antigo_reaparecendo_revoga_a_sessao_inteira()
    {
        var stolen = await LoginAsync();
        var current = (await RenewAsync(stolen)).Cookie;
        await ExecuteAsync("UPDATE refresh_tokens SET \"RotatedAt\" = now() - interval '5 minutes' WHERE \"RotatedAt\" IS NOT NULL");

        Assert.Null((await RenewAsync(stolen)).Result);
        Assert.Null((await RenewAsync(current)).Result);
    }

    [Fact]
    public async Task Sair_ou_desativar_o_usuario_encerra_a_sessao()
    {
        var cookie = await LoginAsync();
        await ExecuteAsync("UPDATE users SET \"IsActive\" = false");
        Assert.Null((await RenewAsync(cookie)).Result);

        await ExecuteAsync("UPDATE users SET \"IsActive\" = true");
        await RequestAsync(cookie, async (s, http) => { await s.EndAsync(http, default); return true; });
        Assert.Null((await RenewAsync(cookie)).Result);
        Assert.Null((await RenewAsync(null)).Result);
    }
}
