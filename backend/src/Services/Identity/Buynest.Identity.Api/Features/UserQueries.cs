using Buynest.BuildingBlocks.Persistence;
using Buynest.Identity.Api.Persistence;
using Buynest.SharedKernel.Paging;
using Microsoft.EntityFrameworkCore;

namespace Buynest.Identity.Api.Features
{
    public sealed record UserListItem(Guid Id, string Name, string Email, string Role, bool IsActive, DateTime CreatedAt);

    public static class UserQueries
    {
        /// <summary>
        /// Usuários de uma empresa, com busca por nome ou e-mail. O tenant é obrigatório: a tabela users fica fora do
        /// Row-Level Security (o login procura o e-mail antes de saber a empresa), então este é o único filtro.
        /// </summary>
        public static Task<PagedResult<UserListItem>> ListUsersAsync(
            this IdentityDbContext db, Guid tenantId, PagedRequest page, CancellationToken ct = default)
        {
            var query = db.Users.AsNoTracking().Where(u => u.TenantId == tenantId);

            if (!string.IsNullOrWhiteSpace(page.Search))
            {
                var term = $"%{page.Search.Trim()}%";
                query = query.Where(u => EF.Functions.ILike(u.Name, term) || EF.Functions.ILike(u.Email, term));
            }

            return query
                .OrderBy(u => u.Name).ThenBy(u => u.Id) // nomes repetidos: sem o Id, um usuário poderia sumir entre páginas
                .Select(u => new UserListItem(u.Id, u.Name, u.Email, u.Role, u.IsActive, u.CreatedAt))
                .ToPagedResultAsync(page, ct);
        }
    }
}
