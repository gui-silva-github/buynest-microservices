using Buynest.BuildingBlocks.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Buynest.Ordering.Api.Realtime
{
    /// <summary>
    /// WebSocket (SignalR): o servidor EMPURRA mudanças de status para o front (padrão Observer).
    /// Cada conexão entra no grupo do seu tenant.
    /// </summary>
    [Authorize]
    public sealed class OrdersHub : Hub
    {
        public static string TenantGroup(Guid tenantId) => $"tenant:{tenantId}";

        public override async Task OnConnectedAsync()
        {
            var tenant = Context.User?.FindFirst(BuynestClaims.TenantId)?.Value;
            if (Guid.TryParse(tenant, out var tenantId))
                await Groups.AddToGroupAsync(Context.ConnectionId, TenantGroup(tenantId));
            
            await base.OnConnectedAsync();
        }
    }

    public interface IOrderNotifier
    {
        Task NotifyAsync(Guid tenantId, Guid orderId, string number, string status, string? reason);
        Task NotifyTimelineAsync(Guid tenantId, Guid orderId, string step, string? detail, DateTime occurredAt);
    }

    /// <summary>O aviso é só um sinal: se o backplane (Redis) falhar, o pedido já está gravado e a tela confere por HTTP.</summary>
    public sealed class SignalROrderNotifier(IHubContext<OrdersHub> hub, ILogger<SignalROrderNotifier> logger) : IOrderNotifier
    {
        public Task NotifyAsync(Guid tenantId, Guid orderId, string number, string status, string? reason) =>
            SendAsync(tenantId, "OrderStatusChanged", new { orderId, number, status, reason });

        public Task NotifyTimelineAsync(Guid tenantId, Guid orderId, string step, string? detail, DateTime occurredAt) => 
            SendAsync(tenantId, "OrderTimelineUpdated", new { orderId, step, detail, occurredAt });

        private async Task SendAsync(Guid tenantId, string method, object payload)
        {
            try
            {
                await hub.Clients.Group(OrdersHub.TenantGroup(tenantId)).SendAsync(method, payload);
            }
            catch (Exception ex)
            {
                logger.LogWarning("Aviso em tempo real {Method} não enviado: {Message}", method, ex.Message);
            }
        }
    }
}