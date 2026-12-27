using System.Text.Json;
using Buynest.Catalog.Application.Abstractions;
using Buynest.Catalog.Application.Products;
using Buynest.SharedKernel.Paging;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;

namespace Buynest.Catalog.Infrastructure.Caching
{
    /// <summary>
    /// Cache da 1ª página (Redis via IDistributedCache). Invalidado a cada escrita.
    /// É um acelerador OPCIONAL: se o Redis falhar, a leitura vai ao banco e a escrita (que já foi gravada) não vira
    /// erro. O pior caso é a lista ficar desatualizada até a validade de 5 minutos.
    /// </summary>
    public sealed class DistributedProductListCache(
        IDistributedCache cache, ILogger<DistributedProductListCache> logger
    ) : IProductListCache
    {
        private static readonly DistributedCacheEntryOptions EntryOptions = new()
        {
          AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)  
        };

        private static string Key(Guid tenantId) => $"catalog:{tenantId}:products:first-page";

        public async Task<PagedResult<ProductListItem>?> GetFirstPageAsync(Guid tenantId, CancellationToken cancellationToken = default)
        {
            string? json = null;
            await TryAsync("ler", async () => json = await cache.GetStringAsync(Key(tenantId), cancellationToken), cancellationToken);
            return json is null ? null : JsonSerializer.Deserialize<PagedResult<ProductListItem>>(json);
        }

        public Task SetFirstPageAsync(Guid tenantId, PagedResult<ProductListItem> page, CancellationToken cancellationToken = default) =>
            TryAsync("gravar", () => cache.SetStringAsync(Key(tenantId), JsonSerializer.Serialize(page), EntryOptions, cancellationToken), cancellationToken);

        public Task InvalidateAsync(Guid tenantId, CancellationToken cancellationToken = default) =>
            TryAsync("invalidar", () => cache.RemoveAsync(Key(tenantId), cancellationToken), cancellationToken);

        private async Task TryAsync(string operation, Func<Task> action, CancellationToken cancellationToken)
        {
            try
            {
                await action();
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning("Cache indisponível ao {Operation} a lista de produtos: {Message}", operation, ex.Message);
            }
        }
    }
}
