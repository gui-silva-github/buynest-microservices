using Buynest.BuildingBlocks;
using Buynest.BuildingBlocks.Messaging;
using Buynest.BuildingBlocks.Persistence;
using Buynest.Ordering.Api.Application;
using Buynest.Ordering.Api.Infrastructure;
using Buynest.Ordering.Api.Realtime;
using Buynest.Ordering.Api.Saga;
using FluentValidation;
using MassTransit;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults("Ordering");

builder.Services.AddPostgres<OrderingDbContext>(builder.Configuration);
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

// Backplane: com mais de uma cópia do Ordering, cada uma só conhece os próprios navegadores; o Redis repassa os avisos.
var signalR = builder.Services.AddSignalR();
if (builder.Configuration.GetConnectionString("Redis") is { Length: > 0 } redis)
    signalR.AddStackExchangeRedis(redis, o =>
    {
        o.Configuration.ChannelPrefix = RedisChannel.Literal("buynest");
        o.Configuration.AbortOnConnectFail = false; // sem Redis o serviço sobe e segue sem avisos
    });
builder.Services.AddSingleton<IOrderNotifier, SignalROrderNotifier>();
builder.Services.AddScoped<OrderTimelineRecorder>();

builder.Services.Configure<SagaOptions>(builder.Configuration.GetSection(SagaOptions.Section));
builder.Services.AddHostedService<StuckReservationsMonitor>();

// HttpClient tipado + Polly (retry exponencial, circuit breaker, timeout) via Microsoft.Extensions.Http.Resilience
builder.Services.AddTransient<ForwardAuthorizationHandler>();
builder.Services
    .AddHttpClient<ICatalogClient, CatalogClient>(c =>
        c.BaseAddress = new Uri(builder.Configuration["Services:Catalog"] ?? "http://localhost:5002/"))
    .AddHttpMessageHandler<ForwardAuthorizationHandler>()
    // quem está fora espera mais que quem está dentro: gateway 15 s > total 8 s > cada tentativa 3 s
    .AddStandardResilienceHandler(o =>
    {
        o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(8);
        o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(3);
    });

builder.Services.AddMessaging<OrderingDbContext>(builder.Configuration, "ordering", bus =>
{   
    bus.AddSagaStateMachine<OrderStateMachine, OrderState>()
        .EntityFrameworkRepository(r =>
        {
            r.ExistingDbContext<OrderingDbContext>();
            r.UsePostgres();
        });

    bus.AddConsumer<OrderConfirmedConsumer>();
    bus.AddConsumer<OrderCancelledConsumer>();

    // linha do tempo: observam as mensagens da saga (cada um na sua fila)
    bus.AddConsumer<StockReservedTimelineConsumer>();
    bus.AddConsumer<StockReservationFailedTimelineConsumer>();
    bus.AddConsumer<PaymentRequestedTimelineConsumer>();
    bus.AddConsumer<PaymentApprovedTimelineConsumer>();
    bus.AddConsumer<PaymentRejectedTimelineConsumer>();
    bus.AddConsumer<StockConfirmedTimelineConsumer>();
    bus.AddConsumer<StockReleasedTimelineConsumer>();
});

builder.Services.AddControllers();

var app = builder.Build();

app.UseServiceDefaults();
app.MapControllers();
app.MapHub<OrdersHub>("/hubs/orders");

await app.MigrateDatabaseAsync<OrderingDbContext>();

app.Run();