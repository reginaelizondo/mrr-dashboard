'use client';

import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { ChartExportButton } from '@/components/charts/ChartExportButton';
import { formatCurrency, SOURCE_COLORS } from '@/lib/constants';
import { DollarSign, Receipt, Store } from 'lucide-react';
import type { DailySalesRow } from '@/lib/daily-sales';

const STORES = [
  { key: 'apple', label: 'App Store (iOS)', color: SOURCE_COLORS.apple },
  { key: 'google', label: 'Google Play', color: SOURCE_COLORS.google },
  { key: 'stripe', label: 'Web (Stripe)', color: SOURCE_COLORS.stripe },
] as const;

const RANGES = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
] as const;

type Metric = 'gross' | 'net';

function shortDay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function Tip({ active, payload, label, metric }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string; payload: Record<string, unknown> }>; label?: string; metric: Metric }) {
  if (!active || !payload || !payload.length) return null;
  const total = payload.reduce((a, e) => a + (e.value || 0), 0);
  const estimated = payload[0]?.payload?._estimated as boolean;
  return (
    <div className="rounded-xl border border-border/50 bg-white p-3 shadow-xl min-w-[200px]">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        {label ? new Date(String(label) + 'T00:00:00Z').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }) : ''}
        {estimated && <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 uppercase">estimado</span>}
      </p>
      {payload.map((e, i) => (
        <div key={i} className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: e.color }} />{e.name}</span>
          <span className="font-semibold text-[#0E3687] tabular-nums">{formatCurrency(e.value)}</span>
        </div>
      ))}
      <div className="mt-1.5 pt-1.5 border-t border-border/30 flex items-center justify-between text-sm font-semibold text-[#0E3687]">
        <span>Total {metric === 'gross' ? 'bruto' : 'neto'}</span>
        <span className="tabular-nums">{formatCurrency(total)}</span>
      </div>
    </div>
  );
}

export function DailySalesContent({ rows }: { rows: DailySalesRow[] }) {
  const [metric, setMetric] = useState<Metric>('gross');
  const [days, setDays] = useState<number>(30);

  const view = useMemo(() => rows.slice(-days), [rows, days]);

  const chartData = view.map((r) => ({
    date: r.date,
    apple: metric === 'gross' ? r.apple_gross : r.apple_net,
    google: metric === 'gross' ? r.google_gross : r.google_net,
    stripe: metric === 'gross' ? r.stripe_gross : r.stripe_net,
    _estimated: r.estimated,
  }));

  const totals = view.reduce(
    (a, r) => ({
      gross: a.gross + r.gross, net: a.net + r.net, refunds: a.refunds + r.refunds,
      apple: a.apple + (metric === 'gross' ? r.apple_gross : r.apple_net),
      google: a.google + (metric === 'gross' ? r.google_gross : r.google_net),
      stripe: a.stripe + (metric === 'gross' ? r.stripe_gross : r.stripe_net),
    }),
    { gross: 0, net: 0, refunds: 0, apple: 0, google: 0, stripe: 0 }
  );
  const shownTotal = metric === 'gross' ? totals.gross : totals.net;
  const netPct = totals.gross > 0 ? ((totals.net / totals.gross) * 100).toFixed(1) : '0.0';

  const exportData = view.map((r) => ({
    Fecha: r.date,
    'Apple bruto': r.apple_gross, 'Apple neto': r.apple_net,
    'Google bruto': r.google_gross, 'Google neto': r.google_net,
    'Stripe bruto': r.stripe_gross, 'Stripe neto': r.stripe_net,
    'Total bruto': r.gross, 'Total neto': r.net,
    Reembolsos: r.refunds,
    Estimado: r.estimated ? 'sí' : 'no',
  }));

  const anyEstimated = view.some((r) => r.estimated);

  return (
    <div className="space-y-6">
      {/* Controles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border/60 bg-white p-0.5">
          {(['gross', 'net'] as Metric[]).map((m) => (
            <button key={m} onClick={() => setMetric(m)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${metric === m ? 'bg-[#0E3687] text-white shadow-sm' : 'text-muted-foreground hover:bg-muted/50'}`}>
              {m === 'gross' ? 'Venta bruta' : 'Venta neta'}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-border/60 bg-white p-0.5">
          {RANGES.map((r) => (
            <button key={r.days} onClick={() => setDays(r.days)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${days === r.days ? 'bg-[#0086D8] text-white shadow-sm' : 'text-muted-foreground hover:bg-muted/50'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Totales del periodo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label={`Venta ${metric === 'gross' ? 'bruta' : 'neta'} (periodo)`} value={shownTotal} icon={DollarSign} accentColor="teal"
          subtitle={`${view.length} días · ${metric === 'gross' ? 'lo que pagó el cliente' : 'lo que depositan las tiendas'}`} />
        <MetricCard label="Apple" value={totals.apple} icon={Store} accentColor="navy"
          subtitle={`${totals.gross > 0 ? ((totals.apple / shownTotal) * 100).toFixed(0) : 0}% del total`} />
        <MetricCard label="Google" value={totals.google} icon={Store} accentColor="green"
          subtitle={`${totals.gross > 0 ? ((totals.google / shownTotal) * 100).toFixed(0) : 0}% del total`} />
        <MetricCard label="Neto / bruto" value={Number(netPct)} format="percent" icon={Receipt} accentColor="rose"
          subtitle={`Bruto $${Math.round(totals.gross).toLocaleString()} · neto $${Math.round(totals.net).toLocaleString()}`} />
      </div>

      {/* Gráfica apilada */}
      <Card className="overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#0086D8] via-[#45C94E] to-[#0E3687]" />
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-[#0E3687]">
              Venta diaria {metric === 'gross' ? 'bruta' : 'neta'} por tienda
            </CardTitle>
            <ChartExportButton data={exportData} filename={`ventas-diarias-${metric}`} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {metric === 'gross'
              ? 'Bruto = lo que pagó el cliente, con impuesto (paid_usd).'
              : 'Neto = lo que deposita cada tienda, sin impuesto ni comisión (net_usd).'}
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.6} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8"
                  interval="preserveStartEnd" minTickGap={28} tickFormatter={shortDay} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} stroke="#94A3B8" tickFormatter={(v) => formatCurrency(v)} />
                <Tooltip content={<Tip metric={metric} />} cursor={{ fill: 'rgba(0,134,216,0.05)' }} />
                <Legend />
                {STORES.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.label} stackId="store" fill={s.color}
                    radius={s.key === 'stripe' ? [3, 3, 0, 0] : [0, 0, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          {anyEstimated && (
            <p className="text-[11px] text-amber-700 mt-2 border-t border-border/40 pt-2">
              Algunos días recientes son <b>estimados</b>: Apple publica su reporte con 1–2 días de retraso y el mes en curso de Google es preliminar hasta el cierre.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-[#0E3687]">Detalle diario</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-xs text-muted-foreground border-b border-border/50">
                  <th className="text-left font-medium py-2 pr-3">Fecha</th>
                  <th className="text-right font-medium py-2 px-3">Apple</th>
                  <th className="text-right font-medium py-2 px-3">Google</th>
                  <th className="text-right font-medium py-2 px-3">Stripe</th>
                  <th className="text-right font-medium py-2 pl-3">Total {metric === 'gross' ? 'bruto' : 'neto'}</th>
                </tr>
              </thead>
              <tbody>
                {[...view].reverse().map((r) => {
                  const a = metric === 'gross' ? r.apple_gross : r.apple_net;
                  const g = metric === 'gross' ? r.google_gross : r.google_net;
                  const s = metric === 'gross' ? r.stripe_gross : r.stripe_net;
                  return (
                    <tr key={r.date} className="border-b border-border/30 last:border-0">
                      <td className="py-1.5 pr-3 text-left">
                        {shortDay(r.date)}
                        {r.estimated && <span className="ml-1.5 text-[9px] font-bold text-amber-600 uppercase">est</span>}
                      </td>
                      <td className="py-1.5 px-3 text-right">{formatCurrency(a)}</td>
                      <td className="py-1.5 px-3 text-right">{formatCurrency(g)}</td>
                      <td className="py-1.5 px-3 text-right">{formatCurrency(s)}</td>
                      <td className="py-1.5 pl-3 text-right font-semibold text-[#0E3687]">{formatCurrency(a + g + s)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
