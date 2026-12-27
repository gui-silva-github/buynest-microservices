namespace Buynest.BuildingBlocks.Auth;

public sealed class JwtOptions
{
    public const string Section = "Jwt";

    public string Issuer { get; init; } = "buynest-identity";
    public string Audience { get; init; } = "buynest";
    /// <summary>
    /// RSA pública (SubjectPublicKeyInfo em base64, uma linha). Todos os serviços têm: serve só para CONFERIR tokens.
    /// </summary>
    public string PublicKey { get; init; } = string.Empty;
    /// <summary>
    /// RSA privada (PKCS#8 em base64, uma linha). Só o Identity tem: é a única capaz de EMITIR tokens.
    /// Em produção: Azure Key Vault / variável de ambiente.
    /// </summary>
    public string PrivateKey { get; init; } = string.Empty;
    /// <summary>Curto de propósito: um token vazado vale pouco. Quem mantém a sessão é o refresh token.</summary>
    public int ExpirationMinutes { get; init; } = 15;
}

public static class BuynestClaims
{
    public const string Subject = "sub";
    public const string Name = "name";
    public const string Email = "email";
    public const string Role = "role";
    public const string TenantId = "tenant_id";
}

public static class Roles
{
    public const string Admin = "Admin";
    public const string Operator = "Operator";
}

public static class Policies
{
    public const string AdminOnly = "AdminOnly";
}
