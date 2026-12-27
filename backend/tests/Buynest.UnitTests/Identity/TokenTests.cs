using System.Security.Cryptography;
using Buynest.BuildingBlocks.Auth;
using Buynest.Identity.Api.Domain;
using Buynest.Identity.Api.Services;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Buynest.UnitTests.Identity;

public class TokenTests
{
    private static readonly RSA Rsa = RSA.Create(2048);
    private static readonly string PublicKey = Convert.ToBase64String(Rsa.ExportSubjectPublicKeyInfo());
    private static readonly string PrivateKey = Convert.ToBase64String(Rsa.ExportPkcs8PrivateKey());

    [Fact]
    public async Task Token_do_Identity_e_conferido_so_com_a_chave_publica()
    {
        var user = User.Create(Guid.NewGuid(), "Ana", "ana@x.com", Roles.Admin);
        var token = new TokenService(Options.Create(new JwtOptions { PublicKey = PublicKey, PrivateKey = PrivateKey })).CreateToken(user, "Loja");

        Assert.InRange(token.ExpiresAt, DateTime.UtcNow.AddMinutes(14), DateTime.UtcNow.AddMinutes(16));
        var result = await ValidateAsync(token.AccessToken, PublicKey);
        Assert.True(result.IsValid);
        Assert.Equal(user.TenantId.ToString(), result.Claims[BuynestClaims.TenantId]);

        using var other = RSA.Create(2048);
        Assert.False((await ValidateAsync(token.AccessToken, Convert.ToBase64String(other.ExportSubjectPublicKeyInfo()))).IsValid);
    }

    [Fact]
    public void Chave_privada_e_aceita_nos_dois_formatos_do_openssl()
    {
        Assert.Equal(2048, JwtKeys.LoadPrivateKey(PrivateKey).KeySize); // PKCS#8
        Assert.Equal(2048, JwtKeys.LoadPrivateKey(Convert.ToBase64String(Rsa.ExportRSAPrivateKey())).KeySize); // PKCS#1
    }

    [Fact]
    public void Chave_ausente_ou_invalida_diz_o_que_configurar()
    {
        Assert.Contains("Jwt:PublicKey", Assert.Throws<InvalidOperationException>(() => JwtKeys.LoadPublicKey("")).Message);
        Assert.Contains("Jwt:PrivateKey", Assert.Throws<InvalidOperationException>(() => JwtKeys.LoadPrivateKey("não é base64")).Message);
    }

    [Fact]
    public void Refresh_token_trocado_vale_so_dentro_da_tolerancia()
    {
        var now = DateTime.UtcNow;
        var token = RefreshToken.Create(Guid.NewGuid(), "hash", now, TimeSpan.FromDays(7));
        Assert.True(token.IsUsable(now));

        token.Rotate(now);

        Assert.True(token.IsUsable(now.AddSeconds(10))); // outra aba renovando junto
        Assert.True(token.IsReplay(now.AddMinutes(1)));
        Assert.False(token.IsUsable(now.AddMinutes(1)));
        Assert.False(RefreshToken.Create(Guid.NewGuid(), "h", now, TimeSpan.FromDays(7)).IsUsable(now.AddDays(8)));
    }

    private static Task<TokenValidationResult> ValidateAsync(string token, string publicKey) =>
        new JsonWebTokenHandler().ValidateTokenAsync(token, new TokenValidationParameters
        {
            ValidIssuer = "buynest-identity",
            ValidAudience = "buynest",
            IssuerSigningKey = JwtKeys.LoadPublicKey(publicKey)
        });
}
