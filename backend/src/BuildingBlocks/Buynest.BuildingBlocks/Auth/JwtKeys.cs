using System.Security.Cryptography;
using Microsoft.IdentityModel.Tokens;

namespace Buynest.BuildingBlocks.Auth;

/// <summary>
/// Chaves RSA do JWT (RS256). Com chave simétrica, todo serviço que confere um token também conseguiria emitir um;
/// com o par, só o Identity tem a privada.
/// </summary>
public static class JwtKeys
{
    private const int MinimumKeySize = 2048;

    public static RsaSecurityKey LoadPublicKey(string base64) =>
        Load(base64, "Jwt:PublicKey", (rsa, bytes) => rsa.ImportSubjectPublicKeyInfo(bytes, out _));

    public static RsaSecurityKey LoadPrivateKey(string base64) =>
        Load(base64, "Jwt:PrivateKey", ImportPrivateKey);

    /// <summary>O mesmo comando do openssl gera PKCS#8 ou PKCS#1, conforme a versão: aceita os dois.</summary>
    private static void ImportPrivateKey(RSA rsa, byte[] bytes)
    {
        try
        {
            rsa.ImportPkcs8PrivateKey(bytes, out _);
        }
        catch (CryptographicException)
        {
            rsa.ImportRSAPrivateKey(bytes, out _);
        }
    }

    private static RsaSecurityKey Load(string base64, string setting, Action<RSA, byte[]> import)
    {
        if (string.IsNullOrWhiteSpace(base64))
            throw new InvalidOperationException($"Configure '{setting}' (chave RSA em base64). Para gerar o par: ./scripts/generate-jwt-keys.sh.");

        var rsa = RSA.Create();
        try
        {
            import(rsa, Convert.FromBase64String(base64));
        }
        catch (Exception ex) when (ex is FormatException or CryptographicException)
        {
            throw new InvalidOperationException($"'{setting}' não é uma chave RSA válida em base64.", ex);
        }

        return rsa.KeySize >= MinimumKeySize
            ? new RsaSecurityKey(rsa)
            : throw new InvalidOperationException($"'{setting}' precisa ter pelo menos {MinimumKeySize} bits.");
    }
}
