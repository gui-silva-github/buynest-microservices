using System.Data.Common;
using Buynest.SharedKernel.Tenancy;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Buynest.BuildingBlocks.Persistence;

/// <summary>
/// Diz ao PostgreSQL quem é o tenant de cada conexão, para as políticas de Row-Level Security (RowLevelSecurity.cs).
/// O filtro global do EF continua sendo a primeira barreira; esta vale também para SQL escrito à mão.
///
/// Superusuários ignoram RLS, por isso a conexão assume o papel "buynest_app", que não é um. Consumers, webhooks e
/// tarefas agendadas não têm tenant e recebem '*' (todos), como já acontece no filtro global.
/// Ao devolver a conexão ao pool, o Npgsql limpa o papel e a configuração (DISCARD ALL).
/// </summary>
public sealed class TenantConnectionInterceptor(ITenantContext tenant) : DbConnectionInterceptor
{
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        using var command = CreateCommand(connection);
        command.ExecuteNonQuery();
    }

    public override async Task ConnectionOpenedAsync(
        DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        await using var command = CreateCommand(connection);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private DbCommand CreateCommand(DbConnection connection)
    {
        var command = connection.CreateCommand();
        command.CommandText = $"SELECT set_config('role', '{RowLevelSecurity.AppRole}', false), set_config('{RowLevelSecurity.TenantSetting}', @tenant, false)";
        var parameter = command.CreateParameter();
        parameter.ParameterName = "tenant";
        parameter.Value = tenant.HasTenant ? tenant.TenantId.ToString() : RowLevelSecurity.AllTenants;
        command.Parameters.Add(parameter);
        return command;
    }
}
