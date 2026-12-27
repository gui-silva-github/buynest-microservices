using Buynest.BuildingBlocks.Persistence;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Buynest.Payment.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class TenantIsolation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Row-Level Security: segunda barreira de isolamento entre empresas, dentro do banco
            migrationBuilder.CreateAppRole();
            migrationBuilder.EnableTenantPolicy("payments");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DisableTenantPolicy("payments");
        }
    }
}
