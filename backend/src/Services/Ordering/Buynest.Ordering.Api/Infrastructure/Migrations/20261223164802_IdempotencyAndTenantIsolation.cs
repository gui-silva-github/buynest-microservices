using Buynest.BuildingBlocks.Persistence;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Buynest.Ordering.Api.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class IdempotencyAndTenantIsolation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Bancos criados pelo EnsureCreated antes da linha do tempo podem não ter esta tabela
            migrationBuilder.Sql("""
                CREATE TABLE IF NOT EXISTS order_timeline (
                    "Id" uuid NOT NULL CONSTRAINT "PK_order_timeline" PRIMARY KEY,
                    "TenantId" uuid NOT NULL,
                    "OrderId" uuid NOT NULL,
                    "Step" character varying(30) NOT NULL,
                    "Detail" character varying(500) NULL,
                    "OccurredAt" timestamp with time zone NOT NULL
                );
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_order_timeline_OrderId_Step" ON order_timeline ("OrderId", "Step");
                """);

            migrationBuilder.AddColumn<string>(
                name: "IdempotencyKey",
                table: "orders",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RequestFingerprint",
                table: "orders",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_orders_TenantId_IdempotencyKey",
                table: "orders",
                columns: new[] { "TenantId", "IdempotencyKey" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_order_sagas_CurrentState_CreatedAt",
                table: "order_sagas",
                columns: new[] { "CurrentState", "CreatedAt" });

            // Row-Level Security: segunda barreira de isolamento entre empresas, dentro do banco
            migrationBuilder.CreateAppRole();
            migrationBuilder.EnableTenantPolicy("orders");
            migrationBuilder.EnableTenantPolicy("order_timeline");
            migrationBuilder.EnableTenantPolicyThroughParent("order_items", "orders", "OrderId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DisableTenantPolicy("order_items");
            migrationBuilder.DisableTenantPolicy("order_timeline");
            migrationBuilder.DisableTenantPolicy("orders");

            migrationBuilder.DropIndex(
                name: "IX_orders_TenantId_IdempotencyKey",
                table: "orders");

            migrationBuilder.DropIndex(
                name: "IX_order_sagas_CurrentState_CreatedAt",
                table: "order_sagas");

            migrationBuilder.DropColumn(
                name: "IdempotencyKey",
                table: "orders");

            migrationBuilder.DropColumn(
                name: "RequestFingerprint",
                table: "orders");
        }
    }
}
