-- 047: venta diaria bruta y neta por tienda (2026-12-02, pedido de Luis: vista operacional).
--
-- store_daily (migración 037, sync cada hora) ya tiene por día, país y tienda lo que pagó el cliente
-- (paid_usd, bruto con impuesto) y lo que deposita la tienda (net_usd, sin impuesto ni comisión), pero
-- sólo se usaba para calibrar el Operativo. Este RPC lo agrega por (fecha, tienda) para la pestaña
-- "Ventas diarias": barras apiladas de bruto/neto por tienda.
--
-- status del día: 'final' si todos los países de esa tienda ese día son definitivos, 'estimado' si alguno
-- aún es preliminar (Apple publica con 1–2 días; el mes en curso de Google es estimado).

CREATE OR REPLACE FUNCTION store_sales_daily(p_start date, p_end date)
RETURNS TABLE (
  date date,
  store text,
  gross_usd numeric,
  net_usd numeric,
  refunds_paid_usd numeric,
  charges bigint,
  status text
)
LANGUAGE sql STABLE AS $fn$
  SELECT date, store,
         SUM(paid_usd)          AS gross_usd,
         SUM(net_usd)           AS net_usd,
         SUM(refunds_paid_usd)  AS refunds_paid_usd,
         SUM(charges)::bigint   AS charges,
         CASE WHEN bool_or(status = 'estimado') THEN 'estimado' ELSE 'final' END AS status
  FROM store_daily
  WHERE date >= p_start AND date <= p_end
  GROUP BY date, store
  ORDER BY date, store;
$fn$;

-- Prueba rápida:
-- SELECT * FROM store_sales_daily((CURRENT_DATE - 7), CURRENT_DATE);
