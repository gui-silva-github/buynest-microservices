using Buynest.BuildingBlocks.Api;
using Buynest.BuildingBlocks.Messaging;
using Buynest.BuildingBlocks.Persistence;
using Buynest.Catalog.Application.Abstractions;
using Buynest.Catalog.Domain.Products;
using Buynest.Catalog.Infrastructure.Caching;
using Buynest.Catalog.Infrastructure.Messaging;
using Buynest.Catalog.Infrastructure.Persistence;
using Buynest.Catalog.Infrastructure.Persistence.Repositories;
using Buynest.Catalog.Infrastructure.Queries;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using StackExchange.Redis;

namespace Buynest.Catalog.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddPostgres<CatalogDbContext>(configuration);
            services.AddSingleton(new UniqueConstraintError(
                "IX_products_TenantId_Sku", "sku_in_use", "Já existe um produto com este SKU."));

            services.AddScoped<IProductRepository, ProductRepository>();
            services.AddScoped<IProductQueries, ProductQueries>();
            services.AddScoped<IIntegrationEventPublisher, MassTransitEventPublisher>();
            // sem estado próprio (só usa o IDistributedCache, que já é singleton): 1 instância basta
            services.AddSingleton<IProductListCache, DistributedProductListCache>();

            // Redis se configurado; senão cache em memória (útil para rodar sem Docker)
            var redis = configuration.GetConnectionString("Redis");
            if (string.IsNullOrWhiteSpace(redis))
                services.AddDistributedMemoryCache();
            else
                services.AddStackExchangeRedisCache(o =>
                {
                    o.ConfigurationOptions = ConfigurationOptions.Parse(redis);
                    // cache é acelerador: sem Redis o serviço sobe, e cada chamada falha na hora em vez de esperar
                    o.ConfigurationOptions.AbortOnConnectFail = false;
                    o.ConfigurationOptions.ConnectTimeout = 1000;
                    o.ConfigurationOptions.AsyncTimeout = 1000;
                    o.ConfigurationOptions.BacklogPolicy = BacklogPolicy.FailFast;
                    o.InstanceName = "buynest:"; // prefixo das chaves: o Redis pode ser compartilhado
                });

            // MassTransit + RabbitMQ + Outbox no CatalogDbContext (sem isso o IPublishEndpoint não existe)
            services.AddMessaging<CatalogDbContext>(configuration, "catalog");

            return services;
        }
    }
}
