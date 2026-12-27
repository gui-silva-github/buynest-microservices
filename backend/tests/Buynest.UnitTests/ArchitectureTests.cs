using Buynest.Catalog.Domain.Products;
using Buynest.Contracts;
using Buynest.SharedKernel.Domain;

namespace Buynest.UnitTests;

/// <summary>As fronteiras do Capítulo 3 e 5 do guia: se alguém as cruzar, o teste falha.</summary>
public class ArchitectureTests
{
    [Fact]
    public void Dominio_do_catalogo_so_referencia_o_SharedKernel() =>
        Assert.Equal(["Buynest.SharedKernel"], ExternalReferences(typeof(Product)));

    [Theory]
    [InlineData(typeof(Entity))]
    [InlineData(typeof(OrderSubmitted))]
    public void Nucleo_compartilhado_e_contratos_nao_dependem_de_ninguem(Type type) =>
        Assert.Empty(ExternalReferences(type));

    private static IEnumerable<string> ExternalReferences(Type type) =>
        type.Assembly.GetReferencedAssemblies().Select(a => a.Name!)
            .Where(name => !name.StartsWith("System.", StringComparison.Ordinal) && name != "netstandard");
}
