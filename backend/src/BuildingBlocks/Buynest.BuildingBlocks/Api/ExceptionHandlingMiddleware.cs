using System.Diagnostics;
using Buynest.SharedKernel.Exceptions;
using FluentValidation;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace Buynest.BuildingBlocks.Api {
    /// <summary>
    /// Tradução de um índice único para o erro que a tela conhece (ex.: IX_users_Email -> email_in_use).
    /// Cada serviço registra os seus; o middleware não conhece regra de nenhum deles.
    /// </summary>
    public sealed record UniqueConstraintError(string ConstraintName, string Code, string Message);

    /// <summary>
    /// Middleware global: transforma exceções em respostas HTTP padronizadas (ApiErrorResponse).
    /// Evita try/catch espalhado nos controllers.
    /// </summary>
    public sealed class ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger,
        IEnumerable<UniqueConstraintError> uniqueConstraints
    ) {
        public async Task InvokeAsync(HttpContext context) {
            try {
                await next(context);
            }
            catch (Exception ex) when (!context.Response.HasStarted) {
                await HandleAsync(context, ex);
            }
        }

        private async Task HandleAsync(HttpContext context, Exception exception) {
            (int Status, ApiErrorResponse Body) result = exception switch
            {
                ValidationException v => (StatusCodes.Status400BadRequest, new ApiErrorResponse(
                    "validation_error",
                    "Um ou mais campos são inválidos.",
                    v.Errors
                        .GroupBy(e => ToCamelCase(e.PropertyName))
                        .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray()))),
                NotFoundException nf => (StatusCodes.Status404NotFound, new ApiErrorResponse("not_found", nf.Message)),
                BusinessRuleException br => (StatusCodes.Status422UnprocessableEntity, new ApiErrorResponse(br.Code, br.Message)),
                ConflictException cf => (StatusCodes.Status409Conflict, new ApiErrorResponse(cf.Code, cf.Message)),
                UnauthorizedAccessException ua => (StatusCodes.Status401Unauthorized, new ApiErrorResponse("unauthorized", ua.Message)),
                DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, new ApiErrorResponse(
                    "concurrency_conflict",
                    "O registro foi alterado por outra pessoa. Recarregue e tente novamente.")),
                // corrida: as duas requisições passaram pela checagem prévia e o índice único barrou a segunda
                DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pg } =>
                    (StatusCodes.Status409Conflict, ToUniqueConflict(pg.ConstraintName)),
                _ => (StatusCodes.Status500InternalServerError, new ApiErrorResponse("internal_error", "Ocorreu um erro inesperado."))    
            };

            // o mesmo id do OpenTelemetry: com ele o suporte acha o caminho da requisição em todos os serviços
            var traceId = Activity.Current?.TraceId.ToString() ?? context.TraceIdentifier;

            if (result.Status >= 500)
                logger.LogError(exception, "Erro não tratado em {Path} (trace {TraceId})", context.Request.Path, traceId);
            else
                logger.LogWarning("Requisição {Path} falhou com {Status}: {Message} (trace {TraceId})",
                    context.Request.Path, result.Status, exception.Message, traceId);

            context.Response.StatusCode = result.Status;
            await context.Response.WriteAsJsonAsync(result.Body with { TraceId = traceId });
        }

        private ApiErrorResponse ToUniqueConflict(string? constraintName)
        {
            var known = uniqueConstraints.FirstOrDefault(c => c.ConstraintName == constraintName);
            return known is null
                ? new ApiErrorResponse("duplicate_record", "Já existe um registro com estes dados.")
                : new ApiErrorResponse(known.Code, known.Message);
        }

        private static string ToCamelCase(string value) =>
            string.IsNullOrEmpty(value) ? value : char.ToLowerInvariant(value[0]) + value[1..];
    }
}