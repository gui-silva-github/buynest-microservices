using Buynest.BuildingBlocks.Auth;
using Buynest.Identity.Api.Domain;
using Buynest.Identity.Api.Features;
using Buynest.Identity.Api.Persistence;
using Buynest.SharedKernel.Paging;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class UserListTests(PostgresFixture postgres)
{
    private readonly Tenant _shop = Tenant.Create("Loja");
    private readonly Tenant _other = Tenant.Create("Outra");

    /// <summary>12 usuários de mesmo nome na loja (o pior caso para a ordenação) e um em outra empresa.</summary>
    private async Task<IdentityDbContext> SeedAsync()
    {
        var database = await postgres.NewMigratedDatabaseAsync<IdentityDbContext>();
        var db = PostgresFixture.Open<IdentityDbContext>(database, TestTenant.None);
        var users = Enumerable.Range(1, 12).Select(i => User.Create(_shop.Id, "Ana", $"ana{i:00}@loja.com", Roles.Operator))
            .Append(User.Create(_other.Id, "Ana", "ana@outra.com", Roles.Admin)).ToList();
        users.ForEach(u => u.SetPasswordHash("x"));
        db.AddRange(_shop, _other);
        db.AddRange(users);
        await db.SaveChangesAsync();
        return db;
    }

    [Fact]
    public async Task Lista_10_por_pagina_sem_repetir_nem_mostrar_outra_empresa()
    {
        await using var db = await SeedAsync();

        var first = await db.ListUsersAsync(_shop.Id, new PagedRequest());
        var second = await db.ListUsersAsync(_shop.Id, new PagedRequest(PageIndex: 2));

        Assert.Equal((10, 12, 2, true), (first.Items.Count, first.TotalCount, first.TotalPages, first.HasNextPage));
        Assert.Equal((2, false), (second.Items.Count, second.HasNextPage));
        var emails = first.Items.Concat(second.Items).Select(u => u.Email).ToList();
        Assert.Equal(12, emails.Distinct().Count());
        Assert.DoesNotContain("ana@outra.com", emails);
    }

    [Theory]
    [InlineData("ANA07", 1)]
    [InlineData(" ana ", 12)]
    [InlineData("outra.com", 0)]
    public async Task Busca_por_nome_ou_email_so_dentro_da_empresa(string search, int expected)
    {
        await using var db = await SeedAsync();

        var page = await db.ListUsersAsync(_shop.Id, new PagedRequest(Search: search));

        Assert.Equal(expected, page.TotalCount);
    }
}
