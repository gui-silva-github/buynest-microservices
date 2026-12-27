using System;
using Buynest.BuildingBlocks.Persistence;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Buynest.Inventory.Api.Adapters.Out.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class CatalogUpdatesAndTenantIsolation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "CatalogUpdatedAt",
                table: "stock_items",
                type: "timestamp with time zone",
                nullable: true);

            // Row-Level Security: segunda barreira de isolamento entre empresas, dentro do banco
            migrationBuilder.CreateAppRole();
            migrationBuilder.EnableTenantPolicy("stock_items");
            migrationBuilder.EnableTenantPolicyThroughParent("stock_movements", "stock_items", "StockItemId");
            migrationBuilder.EnableTenantPolicyThroughParent("stock_reservations", "stock_items", "StockItemId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DisableTenantPolicy("stock_reservations");
            migrationBuilder.DisableTenantPolicy("stock_movements");
            migrationBuilder.DisableTenantPolicy("stock_items");

            migrationBuilder.DropColumn(
                name: "CatalogUpdatedAt",
                table: "stock_items");
        }
    }
}
