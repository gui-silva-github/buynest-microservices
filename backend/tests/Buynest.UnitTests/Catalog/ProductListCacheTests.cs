using Buynest.Catalog.Application.Products;
using Buynest.Catalog.Infrastructure.Caching;
using Buynest.SharedKernel.Paging;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;
using NSubstitute.ExceptionExtensions;

namespace Buynest.UnitTests.Catalog;

public class ProductListCacheTests
{
    private static readonly PagedResult<ProductListItem> Page = new([], 1, 10, 0);

    [Fact]
    public async Task Redis_fora_do_ar_nao_derruba_leitura_nem_escrita()
    {
        var broken = Substitute.For<IDistributedCache>();
        broken.GetAsync(default!, default).ThrowsAsyncForAnyArgs(new TimeoutException());
        broken.SetAsync(default!, default!, default!, default).ThrowsAsyncForAnyArgs(new TimeoutException());
        broken.RemoveAsync(default!, default).ThrowsAsyncForAnyArgs(new TimeoutException());
        var cache = new DistributedProductListCache(broken, NullLogger<DistributedProductListCache>.Instance);

        Assert.Null(await cache.GetFirstPageAsync(Guid.NewGuid()));
        await cache.SetFirstPageAsync(Guid.NewGuid(), Page);
        await cache.InvalidateAsync(Guid.NewGuid());
    }

    [Fact]
    public async Task Uma_empresa_nao_ve_o_cache_da_outra_e_invalidar_apaga()
    {
        var memory = new MemoryDistributedCache(Options.Create(new MemoryDistributedCacheOptions()));
        var cache = new DistributedProductListCache(memory, NullLogger<DistributedProductListCache>.Instance);
        var tenant = Guid.NewGuid();

        await cache.SetFirstPageAsync(tenant, Page);
        Assert.NotNull(await cache.GetFirstPageAsync(tenant));
        Assert.Null(await cache.GetFirstPageAsync(Guid.NewGuid()));

        await cache.InvalidateAsync(tenant);
        Assert.Null(await cache.GetFirstPageAsync(tenant));
    }
}
