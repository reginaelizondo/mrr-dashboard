export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getDailySales } from '@/lib/daily-sales';
import { getLastSync } from '@/lib/dashboard';
import { SyncStatus } from '@/components/dashboard/SyncStatus';
import { ManualSyncButton } from '@/components/dashboard/ManualSyncButton';
import { DailySalesContent } from '@/components/dashboard/DailySalesContent';
import { Skeleton } from '@/components/ui/skeleton';

export default async function VentasDiariasPage() {
  const [rows, lastSync] = await Promise.all([getDailySales(), getLastSync()]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0E3687]">Ventas diarias</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Venta bruta y neta por tienda, día a día (reporte de cada tienda, sincronizado cada hora)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SyncStatus lastSync={lastSync} />
          <ManualSyncButton />
        </div>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <DailySalesContent rows={rows} />
      </Suspense>
    </div>
  );
}
