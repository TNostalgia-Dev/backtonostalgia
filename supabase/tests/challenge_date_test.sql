-- 3.1 Día de juego: cambio a las 09:00 de Madrid, con horario de verano.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Antes y después de las 09:00 (spec daily-challenge) -----------------------
select is(public.challenge_date_at('2026-03-12 08:30 Europe/Madrid'), date '2026-03-11',
          'a las 08:30 del 12 de marzo es el día del 11');
select is(public.challenge_date_at('2026-03-12 08:59:59 Europe/Madrid'), date '2026-03-11',
          'a las 08:59:59 sigue siendo el día anterior');
select is(public.challenge_date_at('2026-03-12 09:00 Europe/Madrid'), date '2026-03-12',
          'a las 09:00 del 12 de marzo es el día del 12');
select is(public.challenge_date_at('2026-03-12 23:59 Europe/Madrid'), date '2026-03-12',
          'por la noche sigue siendo el mismo día');

-- Cambio al horario de verano (29 de marzo de 2026, CET -> CEST) ------------
select is(public.challenge_date_at('2026-03-28 08:00:00+00'), date '2026-03-28',
          'en invierno el día empieza a las 08:00 UTC');
select is(public.challenge_date_at('2026-03-29 06:59:59+00'), date '2026-03-28',
          'el día del cambio, a las 06:59:59 UTC (08:59:59 CEST) aún es el día anterior');
select is(public.challenge_date_at('2026-03-29 07:00:00+00'), date '2026-03-29',
          'el día del cambio, el día empieza a las 07:00 UTC (09:00 CEST)');

-- Cambio al horario de invierno (25 de octubre de 2026, CEST -> CET) --------
select is(public.challenge_date_at('2026-10-24 07:00:00+00'), date '2026-10-24',
          'en verano el día empieza a las 07:00 UTC');
select is(public.challenge_date_at('2026-10-25 07:59:59+00'), date '2026-10-24',
          'el día del cambio, a las 07:59:59 UTC (08:59:59 CET) aún es el día anterior');
select is(public.challenge_date_at('2026-10-25 08:00:00+00'), date '2026-10-25',
          'el día del cambio, el día empieza a las 08:00 UTC (09:00 CET)');

-- Inicio de cada día --------------------------------------------------------
select is(public.challenge_day_start('2026-03-28'), timestamptz '2026-03-28 08:00:00+00',
          'inicio de un día de invierno');
select is(public.challenge_day_start('2026-03-29'), timestamptz '2026-03-29 07:00:00+00',
          'inicio del día del cambio al horario de verano');
select is(public.challenge_day_start('2026-10-25'), timestamptz '2026-10-25 08:00:00+00',
          'inicio del día del cambio al horario de invierno');

-- current_challenge_date usa la hora del servidor ---------------------------
select set_config('bn.now', '2026-03-12 08:30 Europe/Madrid', true);
select is(public.current_challenge_date(), date '2026-03-11',
          'current_challenge_date usa la hora del servidor');

-- Es una función auxiliar: los jugadores ven el día por get_today (spec
-- platform-security).
set local role authenticated;
select throws_ok('select public.current_challenge_date()', '42501', null,
                 'los jugadores no pueden llamar a current_challenge_date directamente');

select * from finish();
rollback;
