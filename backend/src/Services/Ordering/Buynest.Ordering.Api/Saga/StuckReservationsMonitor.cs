using Buynest.Contracts;
using Buynest.Ordering.Api.Infrastructure;
using MassTransit;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Buynest.Ordering.Api.Saga
{
    /// <summary>Prazos da saga (seção "Saga").</summary>
    public sealed class SagaOptions
    {
        public const string Section = "Saga";

        /// <summary>Quanto esperar a resposta do Inventory antes de cancelar o pedido.</summary>
        public int StockReservationTimeoutMinutes { get; init; } = 5;
        public int MonitorIntervalSeconds { get; init; } = 30;
    }

    /// <summary>
    /// Prazo da etapa de estoque: se o Inventory nunca responder, avisa a saga, que cancela o pedido.
    /// O Payment já cuida do prazo da cobrança. Um relógio que lê a tabela da saga dispensa o agendador do
    /// MassTransit (plugin do RabbitMQ ou Quartz) e continua valendo depois de um reinício.
    /// Quem decide é a saga: um aviso repetido, ou que chegue depois da resposta, é ignorado por ela.
    /// </summary>
    public sealed class StuckReservationsMonitor(
        IServiceScopeFactory scopes,
        IOptions<SagaOptions> options,
        ILogger<StuckReservationsMonitor> logger
    ) : BackgroundService
    {
        private const int BatchSize = 50;

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            using var timer = new PeriodicTimer(TimeSpan.FromSeconds(options.Value.MonitorIntervalSeconds));

            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ExpireOnceAsync(stoppingToken);
                }
                catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
                {
                    logger.LogError(ex, "Falha ao procurar reservas de estoque sem resposta.");
                }
            }
        }

        public async Task ExpireOnceAsync(CancellationToken ct)
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<OrderingDbContext>();
            var publish = scope.ServiceProvider.GetRequiredService<IPublishEndpoint>();

            var deadline = DateTime.UtcNow.AddMinutes(-options.Value.StockReservationTimeoutMinutes);
            var expired = await db.OrderSagas.AsNoTracking()
                .Where(s => s.CurrentState == nameof(OrderStateMachine.ReservingStock) && s.CreatedAt <= deadline)
                .OrderBy(s => s.CreatedAt)
                .Select(s => s.CorrelationId)
                .Take(BatchSize)
                .ToListAsync(ct);
            if (expired.Count == 0) return;

            foreach (var orderId in expired)
                await publish.Publish(new StockReservationExpired(orderId), ct);
            await db.SaveChangesAsync(ct); // Outbox: só sai com o SaveChanges

            logger.LogWarning("{Count} pedido(s) sem resposta do estoque no prazo.", expired.Count);
        }
    }
}
