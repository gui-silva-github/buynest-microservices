using Buynest.BuildingBlocks.Persistence;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Buynest.Catalog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ProductVersionAndTenantIsolation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "products",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            // Row-Level Security: segunda barreira de isolamento entre empresas, dentro do banco
            migrationBuilder.CreateAppRole();
            migrationBuilder.EnableTenantPolicy("products");
            migrationBuilder.EnableTenantPolicyThroughParent("product_status_history", "products", "ProductId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DisableTenantPolicy("product_status_history");
            migrationBuilder.DisableTenantPolicy("products");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "products");
        }
    }
}
