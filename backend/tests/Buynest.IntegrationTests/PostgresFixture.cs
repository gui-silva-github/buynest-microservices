using Buynest.BuildingBlocks.Persistence;
using Buynest.SharedKernel.Tenancy;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Testcontainers.PostgreSql;

namespace Buynest.IntegrationTests;

/// <summary>
/// PostgreSQL de verdade (precisa do Docker). Índice único, xmin, RLS e migrations são garantias do BANCO: um
/// provedor em memória não provaria nenhuma delas. Um container para todos os testes, um banco por teste.
/// </summary>
public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _container.StartAsync();
    public Task DisposeAsync() => _container.DisposeAsync().AsTask();

    public string NewDatabase() =>
        new NpgsqlConnectionStringBuilder(_container.GetConnectionString()) { Database = $"test_{Guid.NewGuid():N}" }.ConnectionString;

    public async Task<string> NewMigratedDatabaseAsync<TDbContext>() where TDbContext : DbContext
    {
        var connectionString = NewDatabase();
        await MigrateAsync<TDbContext>(connectionString);
        return connectionString;
    }

    public static async Task MigrateAsync<TDbContext>(string connectionString) where TDbContext : DbContext
    {
        await using var provider = new ServiceCollection().AddSingleton<ITenantContext>(TestTenant.None).BuildServiceProvider();
        await PersistenceExtensions.MigrateAsync<TDbContext>(provider, connectionString, NullLogger.Instance);
    }

    /// <summary>Contexto igual ao da aplicação: com o interceptor que informa o tenant ao banco.</summary>
    public static TDbContext Open<TDbContext>(string connectionString, ITenantContext tenant) where TDbContext : DbContext
    {
        var options = new DbContextOptionsBuilder<TDbContext>()
            .UseNpgsql(connectionString)
            .AddInterceptors(new TenantConnectionInterceptor(tenant))
            .Options;
        return (TDbContext)Activator.CreateInstance(typeof(TDbContext),
            typeof(TDbContext).GetConstructors()[0].GetParameters().Length == 2 ? [options, tenant] : [options])!;
    }
}

[CollectionDefinition(Name)]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>
{
    public const string Name = "postgres";
}

public sealed record TestTenant(Guid? Id) : ITenantContext
{
    /// <summary>Consumers e tarefas agendadas: sem token.</summary>
    public static readonly TestTenant None = new((Guid?)null);
    public static TestTenant New() => new(Guid.NewGuid());

    public bool HasTenant => Id.HasValue;
    public Guid TenantId => Id ?? throw new UnauthorizedAccessException();
    public Guid? UserId => Id;
    public string? UserName => "Teste";
}
