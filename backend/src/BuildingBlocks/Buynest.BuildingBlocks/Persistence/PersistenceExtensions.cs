using Buynest.SharedKernel.Domain;
using Buynest.SharedKernel.Paging;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Buynest.BuildingBlocks.Persistence {
    public static class PersistenceExtensions {
        /// <summary>Paginação padrão (Skip/Take + Count) para qualquer IQueryable.</summary>
        public static async Task<PagedResult<T>> ToPagedResultAsync<T>(
            this IQueryable<T> query, PagedRequest request, CancellationToken cancellationToken = default
        ) {
            var total = await query.CountAsync(cancellationToken);
            var items = await query.Skip(request.Skip).Take(request.SafePageSize).ToListAsync(cancellationToken);
            return new PagedResult<T>(items, request.SafePageIndex, request.SafePageSize, total);
        }

        /// <summary>
        /// Registra o DbContext no PostgreSQL com o interceptor de Row-Level Security e o health check do banco.
        /// </summary>
        public static IServiceCollection AddPostgres<TDbContext>(this IServiceCollection services, IConfiguration configuration)
            where TDbContext : DbContext
        {
            services.AddScoped<TenantConnectionInterceptor>();
            services.AddDbContext<TDbContext>((provider, options) => options
                .UseNpgsql(configuration.GetConnectionString("Database"))
                .AddInterceptors(provider.GetRequiredService<TenantConnectionInterceptor>()));
            services.AddHealthChecks().AddCheck<DatabaseHealthCheck<TDbContext>>("postgres");
            return services;
        }

        /// <summary>
        /// Aplica as migrations pendentes na subida (com retry enquanto o Postgres sobe no Docker).
        /// O EF trava a tabela de histórico, então duas cópias do serviço subindo juntas não aplicam a mesma duas vezes.
        /// </summary>
        public static async Task MigrateDatabaseAsync<TDbContext>(this WebApplication app) where TDbContext : DbContext {
            using var scope = app.Services.CreateScope();
            var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("Database");
            var connectionString = app.Configuration.GetConnectionString("Database")!;

            for (var attempt = 1; ; attempt++) {
                try {
                    await MigrateAsync<TDbContext>(scope.ServiceProvider, connectionString, logger);
                    logger.LogInformation("Banco de {Context} pronto.", typeof(TDbContext).Name);
                    return;
                }
                catch (Exception ex) when (attempt < 15) {
                    logger.LogWarning("Banco indisponível (tentativa {Attempt}): {Message}", attempt, ex.Message);
                    await Task.Delay(TimeSpan.FromSeconds(3));
                }
            }
        }

        public static async Task MigrateAsync<TDbContext>(
            IServiceProvider provider, string connectionString, ILogger logger, CancellationToken ct = default
        ) where TDbContext : DbContext {
            // contexto próprio, SEM o interceptor de tenant: migrations rodam como dono das tabelas
            var options = new DbContextOptionsBuilder<TDbContext>().UseNpgsql(connectionString).Options;
            await using var db = ActivatorUtilities.CreateInstance<TDbContext>(provider, options);

            await AdoptLegacyDatabaseAsync(db, logger, ct);
            await db.Database.MigrateAsync(ct);
        }

        /// <summary>
        /// Bancos criados pelo antigo EnsureCreated têm as tabelas, mas não o histórico de migrations. A primeira
        /// migration descreve exatamente aquele esquema: é marcada como aplicada, e só as seguintes rodam.
        /// </summary>
        private static async Task AdoptLegacyDatabaseAsync(DbContext db, ILogger logger, CancellationToken ct) {
            var creator = db.GetService<IRelationalDatabaseCreator>();
            var history = db.GetService<IHistoryRepository>();
            if (!await creator.ExistsAsync(ct) || !await creator.HasTablesAsync(ct)) return;

            // pergunta ao catálogo do Postgres: o ExistsAsync do repositório de histórico responde true mesmo sem a tabela
            var hasHistory = await db.Database
                .SqlQueryRaw<bool>("SELECT to_regclass('\"__EFMigrationsHistory\"') IS NOT NULL AS \"Value\"")
                .SingleAsync(ct);
            if (hasHistory) return;

            var baseline = db.Database.GetMigrations().First();
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            await db.Database.ExecuteSqlRawAsync(history.GetCreateScript(), ct);
            await db.Database.ExecuteSqlRawAsync(history.GetInsertScript(new HistoryRow(baseline, ProductInfo.GetVersion())), ct);
            await transaction.CommitAsync(ct);
            logger.LogInformation("Banco anterior às migrations adotado a partir de {Migration}.", baseline);
        }

        /// <summary>
        /// Ids são gerados no C# (Guid v7), não pelo banco. Sem isso, o EF trataria uma entidade nova
        /// adicionada a uma coleção (ex.: histórico) como "existente" e tentaria um UPDATE.
        /// </summary>
        public static ModelBuilder UseClientGeneratedIds(this ModelBuilder modelBuilder) {
            foreach (var entityType in modelBuilder.Model.GetEntityTypes()
                .Where(t => typeof(Entity).IsAssignableFrom(t.ClrType))
                .ToList()
            )
            {
                modelBuilder.Entity(entityType.ClrType).Property(nameof(Entity.Id)).ValueGeneratedNever();
            }

            return modelBuilder;
        }
    }
}