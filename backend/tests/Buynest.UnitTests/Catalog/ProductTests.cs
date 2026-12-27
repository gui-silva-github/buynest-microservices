using Buynest.Catalog.Domain.Products;
using Buynest.SharedKernel.Exceptions;

namespace Buynest.UnitTests.Catalog;

public class ProductTests
{
    private static Product NewProduct(decimal price = 10m) =>
        Product.Create(Guid.NewGuid(), " nb-001 ", " Notebook ", null, price, ProductCategory.Electronics, false, "ana");

    [Fact]
    public void Create_normaliza_o_sku_e_registra_a_primeira_linha_do_historico()
    {
        var product = NewProduct();

        Assert.Equal("NB-001", product.Sku);
        Assert.Equal("Notebook", product.Name);
        Assert.Equal(ProductStatus.Active, product.Status);
        var history = Assert.Single(product.StatusHistory);
        Assert.Null(history.FromStatus);
        Assert.Equal(ProductStatus.Active, history.ToStatus);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Preco_zero_ou_negativo_e_recusado(decimal price)
    {
        Assert.Equal("invalid_price", Assert.Throws<BusinessRuleException>(() => NewProduct(price)).Code);
        Assert.Equal("invalid_price", Assert.Throws<BusinessRuleException>(
            () => NewProduct().Update("X", null, price, ProductCategory.Other, false)).Code);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("  ")]
    public void Bloquear_exige_motivo(string? reason)
    {
        var product = NewProduct();

        var error = Assert.Throws<BusinessRuleException>(() => product.ChangeStatus(ProductStatus.Blocked, reason, "ana"));

        Assert.Equal("block_reason_required", error.Code);
        Assert.Equal(ProductStatus.Active, product.Status);
        Assert.Single(product.StatusHistory);
    }

    [Fact]
    public void Produto_bloqueado_nao_pode_ser_editado()
    {
        var product = NewProduct();
        product.ChangeStatus(ProductStatus.Blocked, "recall", "ana");

        var error = Assert.Throws<BusinessRuleException>(() => product.Update("Outro", null, 5m, ProductCategory.Other, false));

        Assert.Equal("product_blocked", error.Code);
        Assert.Equal("Notebook", product.Name);
        Assert.False(product.IsAvailableForSale);
    }

    [Fact]
    public void Mudar_para_o_mesmo_status_e_recusado() =>
        Assert.Equal("status_unchanged", Assert.Throws<BusinessRuleException>(
            () => NewProduct().ChangeStatus(ProductStatus.Active, null, null)).Code);

    [Fact]
    public void Editar_a_partir_de_uma_versao_antiga_e_conflito()
    {
        var product = NewProduct(); // Version = 0

        product.EnsureVersion(0);
        Assert.Equal("concurrency_conflict", Assert.Throws<ConflictException>(() => product.EnsureVersion(7)).Code);
    }
}
