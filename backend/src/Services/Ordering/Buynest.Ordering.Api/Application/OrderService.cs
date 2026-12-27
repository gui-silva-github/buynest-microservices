using System.Security.Cryptography;
using System.Text;
using Buynest.BuildingBlocks.Persistence;
using Buynest.Contracts;
using Buynest.Ordering.Api.Domain;
using Buynest.Ordering.Api.Infrastructure;
using Buynest.SharedKernel.Exceptions;
using Buynest.SharedKernel.Paging;
using Buynest.SharedKernel.Tenancy;
using FluentValidation;
using MassTransit;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Buynest.Ordering.Api.Application
{
    public sealed class PlaceOrderRequestValidator : AbstractValidator<PlaceOrderRequest>
    {
        public PlaceOrderRequestValidator()
        {
            RuleFor(x => x.PaymentMethod)
                .Must(m => m is PaymentMethods.CreditCard or PaymentMethods.Pix)
                .WithMessage("Forma de pagamento inválida.");
            RuleFor(x => x.PaymentToken)
                .NotEmpty().WithMessage("Informe os dados do cartão.")
                .When(x => x.PaymentMethod == PaymentMethods.CreditCard);
            RuleFor(x => x.PaymentToken)
                .MaximumLength(100)
                .Matches("^pm_[A-Za-z0-9_]+$").WithMessage("Token de pagamento inválido")
                .When(x => !string.IsNullOrEmpty(x.PaymentToken));
            RuleFor(x => x.Items).NotEmpty().WithMessage("Adicione pelo menos um item.");
            RuleForEach(x => x.Items).ChildRules(item =>
            {
                item.RuleFor(i => i.ProductId).NotEmpty();
                item.RuleFor(i => i.Quantity).InclusiveBetween(1, 999);
            });
        }
    }

    public interface IOrderService
    {
        Task<Guid> PlaceOrderAsync(PlaceOrderRequest request, string? idempotencyKey = null, CancellationToken ct = default);
        Task<PagedResult<OrderListItem>> ListAsync(PagedRequest page, OrderStatus? status, CancellationToken ct = default);
        Task<OrderResponse> GetByIdAsync(Guid id, CancellationToken ct = default);
    }

    public sealed class OrderService(
        OrderingDbContext db,
        ICatalogClient catalog,
        IPublishEndpoint publishEndpoint,
        ITenantContext current,
        IValidator<PlaceOrderRequest> validator
    ) : IOrderService
    {
        public const int MaxIdempotencyKeyLength = 100;

        public async Task<Guid> PlaceOrderAsync(PlaceOrderRequest request, string? idempotencyKey = null, CancellationToken ct = default)
        {
            await validator.ValidateAndThrowAsync(request, ct);

            idempotencyKey = string.IsNullOrWhiteSpace(idempotencyKey) ? null : idempotencyKey.Trim();
            if (idempotencyKey?.Length > MaxIdempotencyKeyLength)
                throw new BusinessRuleException("invalid_idempotency_key", $"Idempotency-Key aceita até {MaxIdempotencyKeyLength} caracteres.");

            var fingerprint = Fingerprint(request);
            if (idempotencyKey is not null && await FindByKeyAsync(idempotencyKey, fingerprint, ct) is { } existing)
                return existing;

            // 1) chamadas SÍNCRONAS ao Catalog (em paralelo) para validar produtos e pegar o preço oficial
            var lines = request.Items.GroupBy(i => i.ProductId)
                .Select(g => new PlaceOrderItem(g.Key, g.Sum(i => i.Quantity)))
                .ToList();
            var products = await Task.WhenAll(lines.Select(l => catalog.GetProductAsync(l.ProductId, ct)));

            var items = lines.Zip(products, (line, product) =>
            {
                if (product is null)
                    throw new BusinessRuleException("product_not_found", $"Produto {line.ProductId} não encontrado.");
                if (product.Status != CatalogProductStatus.Active)
                    throw new BusinessRuleException("product_unavailable", $"O produto '{product.Name}' não está disponível para venda.");
                return (product.Id, product.Sku, product.Name, product.Price, line.Quantity);
            }).ToList();

            var order = Order.Create(current.TenantId, current.UserId ?? Guid.Empty, current.UserName ?? "Cliente",
                request.PaymentMethod, items);
            if (idempotencyKey is not null) order.IdentifyRequest(idempotencyKey, fingerprint);
            
            db.Orders.Add(order);
            db.OrderTimeline.Add(OrderTimelineEntry.Create(
                order.TenantId, order.Id, OrderTimelineStep.OrderPlaced, order.PaymentMethod, order.CreatedAt
            ));

            // 2) comunicação ASSÍNCRONA: o evento vai para a Outbox na mesma transação -> RabbitMQ -> Saga
            await publishEndpoint.Publish(new OrderSubmitted(
                order.Id, order.TenantId, order.CustomerId, order.Total, order.PaymentMethod,
                order.Items.Select(i => new OrderLine(i.ProductId, i.Quantity, i.UnitPrice)).ToList(),
                request.PaymentMethod == PaymentMethods.CreditCard ? request.PaymentToken : null
            ), ct);

            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException ex) when (idempotencyKey is not null
                && ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                // clique duplo simultâneo: as duas passaram pela busca acima e o índice único barrou esta.
                // Pedido e evento foram desfeitos juntos (Outbox); vale o pedido da outra.
                db.ChangeTracker.Clear();
                if (await FindByKeyAsync(idempotencyKey, fingerprint, ct) is { } winner) return winner;
                throw;
            }

            return order.Id;
        }

        private async Task<Guid?> FindByKeyAsync(string idempotencyKey, string fingerprint, CancellationToken ct)
        {
            var tenantId = current.TenantId;
            var order = await db.Orders.AsNoTracking()
                .Where(o => o.TenantId == tenantId && o.IdempotencyKey == idempotencyKey)
                .Select(o => new { o.Id, o.RequestFingerprint })
                .FirstOrDefaultAsync(ct);

            if (order is not null && order.RequestFingerprint != fingerprint)
                throw new ConflictException("idempotency_key_reused", "Esta Idempotency-Key já foi usada em outro pedido.");
            return order?.Id;
        }

        /// <summary>
        /// O token do cartão fica de fora: o Stripe gera um novo a cada tentativa, e a repetição do mesmo carrinho
        /// precisa ser reconhecida como o mesmo pedido.
        /// </summary>
        private static string Fingerprint(PlaceOrderRequest request)
        {
            var items = request.Items
                .GroupBy(i => i.ProductId)
                .OrderBy(g => g.Key)
                .Select(g => $"{g.Key:N}x{g.Sum(i => i.Quantity)}");
            var content = $"{request.PaymentMethod}|{string.Join(',', items)}";
            return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(content)));
        }

        public Task<PagedResult<OrderListItem>> ListAsync(PagedRequest page, OrderStatus? status, CancellationToken ct = default)
        {
            var query = db.Orders.AsNoTracking();

            if (status is not null) query = query.Where(o => o.Status == status);
            if (!string.IsNullOrWhiteSpace(page.Search))
            {
                var term = $"%{page.Search.Trim()}%";
                query = query.Where(o => EF.Functions.ILike(o.Number, term) || EF.Functions.ILike(o.CustomerName, term));
            }

            return query.OrderByDescending(o => o.CreatedAt)
                .Select(o => new OrderListItem(o.Id, o.Number, o.CustomerName, o.Status, o.PaymentMethod, o.Total, o.Items.Count, o.CreatedAt))
                .ToPagedResultAsync(page, ct);
        }

        public async Task<OrderResponse> GetByIdAsync(Guid id, CancellationToken ct = default)
        {
            var order = await db.Orders.AsNoTracking().Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id, ct)
                ?? throw new NotFoundException("Pedido", id);

            var timeline = await db.OrderTimeline.AsNoTracking()
                .Where(e => e.OrderId == id)
                .OrderBy(e => e.OccurredAt)
                .Select(e => new OrderTimelineEntryResponse(e.Step, e.Detail, e.OccurredAt))
                .ToListAsync(ct);

            return new OrderResponse(order.Id, order.Number, order.CustomerId, order.CustomerName, order.Status,
                order.PaymentMethod, order.Total, order.CancelReason, order.CreatedAt, order.UpdatedAt,
                order.Items.Select(i => new OrderItemResponse(i.ProductId, i.Sku, i.ProductName, i.UnitPrice, i.Quantity, i.Subtotal)).ToList(),
                timeline
            );
        }
    }
}
