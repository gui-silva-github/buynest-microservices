using Buynest.BuildingBlocks.Auth;
using Buynest.Identity.Api.Domain;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Buynest.Identity.Api.Services
{
    public interface ITokenService
    {
        TokenResult CreateToken(User user, string tenantName);
    }

    public record TokenResult(string AccessToken, DateTime ExpiresAt);

    public sealed class TokenService(IOptions<JwtOptions> options) : ITokenService
    {
        private readonly JwtOptions _jwt = options.Value;
        // RS256: só o Identity tem a chave privada; os outros serviços conferem com a pública
        private readonly SigningCredentials _credentials =
            new(JwtKeys.LoadPrivateKey(options.Value.PrivateKey), SecurityAlgorithms.RsaSha256);

        public TokenResult CreateToken(User user, string tenantName)
        {
            var expiresAt = DateTime.UtcNow.AddMinutes(_jwt.ExpirationMinutes);

            var descriptor = new SecurityTokenDescriptor
            {
                Issuer = _jwt.Issuer,
                Audience = _jwt.Audience,
                Expires = expiresAt,
                Claims = new Dictionary<string, object>
                {
                    [BuynestClaims.Subject] = user.Id.ToString(),
                    [BuynestClaims.Name] = user.Name,
                    [BuynestClaims.Email] = user.Email,
                    [BuynestClaims.Role] = user.Role,
                    [BuynestClaims.TenantId] = user.TenantId.ToString(),
                    ["tenant_name"] = tenantName
                },
                SigningCredentials = _credentials
            };

            return new TokenResult(new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
        }
    }
}
