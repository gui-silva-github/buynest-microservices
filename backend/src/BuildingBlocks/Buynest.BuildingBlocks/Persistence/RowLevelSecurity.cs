using Microsoft.EntityFrameworkCore.Migrations;

namespace Buynest.BuildingBlocks.Persistence;

/// <summary>SQL das políticas de Row-Level Security, usado pelas migrations dos serviços.</summary>
public static class RowLevelSecurity
{
    public const string AppRole = "buynest_app";
    public const string TenantSetting = "app.tenant_id";
    public const string AllTenants = "*";

    // sem a configuração (conexão que não passou pelo interceptor) o resultado é NULL: nenhuma linha. Falha fechada.
    private const string CurrentTenant = $"current_setting('{TenantSetting}', true)";

    /// <summary>
    /// Cria o papel sem superpoderes usado pela aplicação e libera as tabelas atuais e futuras. Papéis valem para o
    /// servidor inteiro: os serviços sobem juntos, e só um deles consegue criar.
    /// </summary>
    public static void CreateAppRole(this MigrationBuilder migrationBuilder) => migrationBuilder.Sql($"""
        DO $$ BEGIN
            CREATE ROLE {AppRole} NOLOGIN;
        EXCEPTION WHEN duplicate_object OR unique_violation THEN NULL;
        END $$;
        DO $$ BEGIN
            -- quem conecta precisa poder assumir o papel (um superusuário já pode)
            IF NOT pg_has_role(current_user, '{AppRole}', 'MEMBER') THEN
                EXECUTE format('GRANT {AppRole} TO %I', current_user);
            END IF;
        END $$;
        GRANT USAGE ON SCHEMA public TO {AppRole};
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO {AppRole};
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO {AppRole};
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO {AppRole};
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO {AppRole};
        """);

    /// <summary>Tabela com a coluna TenantId.</summary>
    public static void EnableTenantPolicy(this MigrationBuilder migrationBuilder, string table) =>
        CreatePolicy(migrationBuilder, table, $"{CurrentTenant} = '{AllTenants}' OR \"TenantId\"::text = {CurrentTenant}");

    /// <summary>Tabela filha, sem TenantId: a linha é visível se o pai for (a política do pai vale dentro do EXISTS).</summary>
    public static void EnableTenantPolicyThroughParent(
        this MigrationBuilder migrationBuilder, string table, string parentTable, string foreignKey) =>
        CreatePolicy(migrationBuilder, table,
            $"{CurrentTenant} = '{AllTenants}' OR EXISTS (SELECT 1 FROM {parentTable} parent WHERE parent.\"Id\" = {table}.\"{foreignKey}\")");

    public static void DisableTenantPolicy(this MigrationBuilder migrationBuilder, string table) => migrationBuilder.Sql($"""
        DROP POLICY IF EXISTS tenant_isolation ON {table};
        ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
        """);

    private static void CreatePolicy(MigrationBuilder migrationBuilder, string table, string condition) => migrationBuilder.Sql($"""
        ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
        CREATE POLICY tenant_isolation ON {table} USING ({condition}) WITH CHECK ({condition});
        """);
}
