using Buynest.Catalog.Application.Abstractions;
using Buynest.Catalog.Domain.Products;
using Buynest.Contracts;
using Buynest.SharedKernel.Exceptions;
using Buynest.SharedKernel.Tenancy;
using FluentValidation;
using MediatR;

namespace Buynest.Catalog.Application.Products.Commands
{
    /// <param name="Version">Versão que a tela leu. Opcional para não quebrar clientes antigos da API.</param>
    public record UpdateProductCommand(
        Guid Id, string Name, string? Description, decimal Price,
        ProductCategory Category, bool IsFeatured, uint? Version = null
    ) : IRequest;

    public sealed class UpdateProductValidator : AbstractValidator<UpdateProductCommand>
    {
        public UpdateProductValidator()
        {
            RuleFor(x => x.Id).NotEmpty();
            RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
            RuleFor(x => x.Description).MaximumLength(1000);
            RuleFor(x => x.Price).GreaterThan(0);
            RuleFor(x => x.Category).IsInEnum();
        }
    }

    public sealed class UpdateProductHandler(
        IProductRepository repository,
        ITenantContext tenant,
        IIntegrationEventPublisher publisher,
        IProductListCache cache
    ) : IRequestHandler<UpdateProductCommand>
    {
        public async Task Handle(UpdateProductCommand request, CancellationToken cancellationToken)
        {
            var product = await repository.GetByIdAsync(request.Id, cancellationToken)
                ?? throw new NotFoundException("Produto", request.Id);

            if (request.Version is { } version) product.EnsureVersion(version);
            product.Update(request.Name, request.Description, request.Price, request.Category, request.IsFeatured);

            // antes do SaveChanges: o evento entra na Outbox, na mesma transação da edição
            await publisher.PublishAsync(
                new ProductUpdated(product.Id, product.TenantId, product.Name, product.Price, product.UpdatedAt!.Value),
                cancellationToken);

            await repository.SaveChangesAsync(cancellationToken);
            await cache.InvalidateAsync(tenant.TenantId, cancellationToken);
        }
    }
}
