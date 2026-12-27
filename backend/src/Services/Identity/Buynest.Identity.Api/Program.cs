using Buynest.BuildingBlocks;
using Buynest.BuildingBlocks.Api;
using Buynest.BuildingBlocks.Persistence;
using Buynest.Identity.Api.Domain;
using Buynest.Identity.Api.Features;
using Buynest.Identity.Api.Persistence;
using Buynest.Identity.Api.Services;
using FluentValidation;
using Microsoft.AspNetCore.Identity;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults("Identity");

builder.Services.AddPostgres<IdentityDbContext>(builder.Configuration);
builder.Services.AddSingleton(new UniqueConstraintError("IX_users_Email", "email_in_use", "Este e-mail já está em uso."));

builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddSingleton<ITokenService, TokenService>(); // singleton: carrega a chave privada uma vez
builder.Services.Configure<RefreshSessionOptions>(builder.Configuration.GetSection(RefreshSessionOptions.Section));
builder.Services.AddScoped<SessionService>();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

var app = builder.Build();
app.Services.GetRequiredService<ITokenService>(); // chave privada ausente ou inválida derruba a subida, não o primeiro login

app.UseServiceDefaults();
app.MapAuthEndpoints();

await app.MigrateDatabaseAsync<IdentityDbContext>();

app.Run();
