import { createServerClient } from '@/lib/supabase/server';
import { unstable_cache } from 'next/cache';
import { format, subDays } from 'date-fns';

/**
 * Ventas diarias por tienda (bruto y neto), desde store_daily (sync horario).
 *   gross = paid_usd  → lo que pagó el cliente (con impuesto)
 *   net   = net_usd   → lo que deposita la tienda (sin impuesto ni comisión)
 *
 * Una fila por día, con las 3 tiendas pivoteadas. Usa el RPC store_sales_daily
 * (migración 047); si todavía no está aplicado, cae a leer store_daily directo
 * y agregar en Node, para que la pestaña funcione igual.
 */

export type Store = 'apple' | 'google' | 'stripe';

export interface DailySalesRow {
  date: string;                 // YYYY-MM-DD
  apple_gross: number; apple_net: number;
  google_gross: number; google_net: number;
  stripe_gross: number; stripe_net: number;
  gross: number; net: number;   // totales del día
  refunds: number;              // reembolsos del día (bruto), informativo
  estimated: boolean;           // algún reporte del día aún es preliminar
}

interface RpcRow {
  date: string; store: string;
  gross_usd: number | string; net_usd: number | string;
  refunds_paid_usd: number | string; charges: number | string; status: string;
}

function pivot(rows: RpcRow[]): DailySalesRow[] {
  const byDate = new Map<string, DailySalesRow>();
  for (const r of rows) {
    const date = String(r.date).slice(0, 10);
    let row = byDate.get(date);
    if (!row) {
      row = { date, apple_gross: 0, apple_net: 0, google_gross: 0, google_net: 0, stripe_gross: 0, stripe_net: 0, gross: 0, net: 0, refunds: 0, estimated: false };
      byDate.set(date, row);
    }
    const g = Number(r.gross_usd) || 0;
    const n = Number(r.net_usd) || 0;
    if (r.store === 'apple') { row.apple_gross += g; row.apple_net += n; }
    else if (r.store === 'google') { row.google_gross += g; row.google_net += n; }
    else if (r.store === 'stripe') { row.stripe_gross += g; row.stripe_net += n; }
    row.gross += g; row.net += n;
    row.refunds += Number(r.refunds_paid_usd) || 0;
    if (r.status === 'estimado') row.estimated = true;
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Fallback: lee store_daily directo y agrega por (fecha, tienda) en Node. */
async function fetchDirect(start: string, end: string): Promise<RpcRow[]> {
  const supabase = createServerClient();
  const agg = new Map<string, RpcRow>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('store_daily')
      .select('date,store,paid_usd,net_usd,refunds_paid_usd,charges,status')
      .gte('date', start).lte('date', end)
      .order('date').range(from, from + 999);
    if (error) throw new Error(`store_daily: ${error.message}`);
    if (!data || data.length === 0) break;
    for (const r of data) {
      const key = `${r.date}|${r.store}`;
      let c = agg.get(key);
      if (!c) { c = { date: String(r.date), store: String(r.store), gross_usd: 0, net_usd: 0, refunds_paid_usd: 0, charges: 0, status: 'final' }; agg.set(key, c); }
      c.gross_usd = Number(c.gross_usd) + (Number(r.paid_usd) || 0);
      c.net_usd = Number(c.net_usd) + (Number(r.net_usd) || 0);
      c.refunds_paid_usd = Number(c.refunds_paid_usd) + (Number(r.refunds_paid_usd) || 0);
      c.charges = Number(c.charges) + (Number(r.charges) || 0);
      if (r.status === 'estimado') c.status = 'estimado';
    }
    if (data.length < 1000) break;
  }
  return [...agg.values()];
}

const fetchDailySales = unstable_cache(
  async (start: string, end: string): Promise<DailySalesRow[]> => {
    const supabase = createServerClient();
    const { data, error } = await supabase.rpc('store_sales_daily', { p_start: start, p_end: end });
    if (error) {
      // RPC aún no aplicado (migración 047) u otro problema → fallback directo.
      console.warn('[daily-sales] RPC store_sales_daily falló, uso fallback directo:', error.message);
      return pivot(await fetchDirect(start, end));
    }
    return pivot((data || []) as RpcRow[]);
  },
  ['daily-sales'],
  { revalidate: 300, tags: ['snapshots', 'daily-sales'] },
);

/** Ventas diarias por tienda en [start, end]. Por defecto, los últimos 120 días. */
export async function getDailySales(start?: string, end?: string): Promise<DailySalesRow[]> {
  const endDate = end || format(new Date(), 'yyyy-MM-dd');
  const startDate = start || format(subDays(new Date(endDate), 120), 'yyyy-MM-dd');
  return fetchDailySales(startDate, endDate);
}
