create extension if not exists pg_cron;

select cron.schedule('buynest-settle-payments', '* * * * *',
  $$select public.settle_due_payments()$$);

select cron.schedule('buynest-clean-rate-limits', '17 3 * * *',
  $$delete from public.rate_limits where window_start < now() - interval '1 day'$$);
