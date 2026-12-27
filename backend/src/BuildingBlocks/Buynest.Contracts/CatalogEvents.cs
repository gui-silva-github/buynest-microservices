namespace Buynest.Contracts {
    /// <summary>Catalog -> Inventory: produto cadastrado; criar item de estoque zerado.</summary>
    public record ProductCreated(Guid ProductId, Guid TenantId, string Sku, string Name, decimal Price);

    /// <summary>
    /// Catalog -> Inventory: produto editado; atualizar a cópia do nome. OccurredAt permite ignorar um evento
    /// antigo que chegue depois de um mais novo.
    /// </summary>
    public record ProductUpdated(Guid ProductId, Guid TenantId, string Name, decimal Price, DateTime OccurredAt);

    /// <summary>Catalog -> Inventory: produto removido.</summary>
    public record ProductDeleted(Guid ProductId, Guid TenantId);
}