using System.Security.Cryptography;
using System.Text;
using Buynest.Identity.Api.Domain;
using Buynest.Identity.Api.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Buynest.Identity.Api.Services
{
    /// <summary>Configuração da sessão (seção "Session").</summary>
    public sealed class RefreshSessionOptions
    {
        public const string Section = "Session";
        public int RefreshTokenDays { get; init; } = 7;
        /// <summary>false só em desenvolvimento, onde o acesso é por http.</summary>
        public bool SecureCookie { get; init; } = true;
    }

    /// <summary>
    /// Refresh token em cookie httpOnly: o JavaScript da página não consegue ler, então um script malicioso não leva a
    /// sessão. SameSite=Strict impede que outro site dispare a renovação, e o Path limita o envio às rotas de login.
    /// </summary>
    public sealed class SessionService(IdentityDbContext db, IOptions<RefreshSessionOptions> options, ILogger<SessionService> logger)
    {
        public const string CookieName = "buynest_refresh";
        private const string CookiePath = "/api/auth";

        private readonly RefreshSessionOptions _options = options.Value;

        public async Task StartAsync(HttpContext http, User user, CancellationToken ct)
        {
            var now = DateTime.UtcNow;
            // aproveita o login para limpar o que já venceu desta pessoa
            await db.RefreshTokens.Where(t => t.UserId == user.Id && t.ExpiresAt < now).ExecuteDeleteAsync(ct);
            await IssueAsync(http, user.Id, familyId: null, now, ct);
        }

        /// <summary>Troca o refresh token do cookie por um novo. Devolve null se a sessão não vale mais.</summary>
        public async Task<User?> RenewAsync(HttpContext http, CancellationToken ct)
        {
            var now = DateTime.UtcNow;
            var token = await FindAsync(http, ct);

            if (token is not null && token.IsReplay(now))
            {
                logger.LogWarning("Refresh token reutilizado; sessão {FamilyId} do usuário {UserId} revogada.", token.FamilyId, token.UserId);
                await RevokeFamilyAsync(token.FamilyId, now, ct);
            }

            var user = token is not null && token.IsUsable(now)
                ? await db.Users.FirstOrDefaultAsync(u => u.Id == token.UserId && u.IsActive, ct)
                : null;
            if (user is null)
            {
                DeleteCookie(http);
                return null;
            }

            token!.Rotate(now);
            await IssueAsync(http, user.Id, token.FamilyId, now, ct);
            return user;
        }

        public async Task EndAsync(HttpContext http, CancellationToken ct)
        {
            if (await FindAsync(http, ct) is { } token)
                await RevokeFamilyAsync(token.FamilyId, DateTime.UtcNow, ct);
            DeleteCookie(http);
        }

        private async Task IssueAsync(HttpContext http, Guid userId, Guid? familyId, DateTime now, CancellationToken ct)
        {
            var value = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
            var token = RefreshToken.Create(userId, Hash(value), now, TimeSpan.FromDays(_options.RefreshTokenDays), familyId);
            db.RefreshTokens.Add(token);
            await db.SaveChangesAsync(ct);
            http.Response.Cookies.Append(CookieName, value, CookieOptions(token.ExpiresAt));
        }

        private async Task<RefreshToken?> FindAsync(HttpContext http, CancellationToken ct)
        {
            if (!http.Request.Cookies.TryGetValue(CookieName, out var value) || string.IsNullOrEmpty(value)) return null;
            var hash = Hash(value);
            return await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        }

        private Task RevokeFamilyAsync(Guid familyId, DateTime now, CancellationToken ct) =>
            db.RefreshTokens.Where(t => t.FamilyId == familyId && t.RevokedAt == null)
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);

        private void DeleteCookie(HttpContext http) => http.Response.Cookies.Delete(CookieName, CookieOptions(expires: null));

        private CookieOptions CookieOptions(DateTime? expires) => new()
        {
            HttpOnly = true,
            Secure = _options.SecureCookie,
            SameSite = SameSiteMode.Strict,
            Path = CookiePath,
            Expires = expires
        };

        // o token já é aleatório (256 bits): SHA-256 basta, sem o custo de um hash de senha
        private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    }
}
