using Buynest.SharedKernel.Domain;

namespace Buynest.Identity.Api.Domain
{
    /// <summary>
    /// Sessão longa, trocada a cada uso (rotação). O banco guarda só o hash: quem ler a tabela não consegue usá-la.
    /// Todos os tokens nascidos do mesmo login formam uma família: se um token já trocado reaparecer, alguém copiou o
    /// cookie, e a família inteira é revogada.
    /// </summary>
    public sealed class RefreshToken : Entity
    {
        /// <summary>Duas abas podem renovar com o mesmo cookie quase juntas: dentro deste intervalo não é roubo.</summary>
        public static readonly TimeSpan ReuseGracePeriod = TimeSpan.FromSeconds(30);

        private RefreshToken() {}

        public Guid UserId { get; private set; }
        public Guid FamilyId { get; private set; }
        public string TokenHash { get; private set; } = null!;
        public DateTime CreatedAt { get; private set; }
        public DateTime ExpiresAt { get; private set; }
        public DateTime? RotatedAt { get; private set; }
        public DateTime? RevokedAt { get; private set; }

        public static RefreshToken Create(Guid userId, string tokenHash, DateTime utcNow, TimeSpan lifetime, Guid? familyId = null) => new()
        {
            UserId = userId,
            FamilyId = familyId ?? Guid.CreateVersion7(),
            TokenHash = tokenHash,
            CreatedAt = utcNow,
            ExpiresAt = utcNow + lifetime
        };

        public bool IsUsable(DateTime utcNow) => RevokedAt is null && ExpiresAt > utcNow && !IsReplay(utcNow);

        /// <summary>Já foi trocado há mais tempo que a tolerância: sinal de cookie copiado.</summary>
        public bool IsReplay(DateTime utcNow) => RotatedAt is { } rotatedAt && rotatedAt + ReuseGracePeriod < utcNow;

        public void Rotate(DateTime utcNow) => RotatedAt ??= utcNow;
    }
}
