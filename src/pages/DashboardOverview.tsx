import { useMemo, useState } from 'react';
import { IconPlus, IconMapPinPlus, IconClipboardCheck, IconTags, IconMapPin } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedStandorte } from '@/types/enriched';
import { lookupKey, formatDate } from '@/lib/formatters';
import { reverseGeocodeDetailed } from '@/lib/ai';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel } from '@/i18n';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { MapWidget, type MapMarker, type MapTone } from '@/components/widgets/MapWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type StatusFilter = 'neu' | 'veraltet' | null;

function toneFor(status: string | undefined): MapTone {
  if (status === 'neu') return 'warning';
  if (status === 'geprueft') return 'success';
  return 'default';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { kategorien } = data;
  const clock = useClock();
  const [filter, setFilter] = useState<StatusFilter>(null);

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'standorte') return undefined;
      const rec = top.record;
      const st = lookupKey(rec.fields.bearbeitungsstatus);
      if (st && st !== 'neu') return undefined;
      const go = flowActionFor('standorte', 'bearbeitungsstatus', rec.record_id, 'geprueft');
      return go ? { label: tx('Meldung prüfen'), onClick: go } : undefined;
    },
  });
  const enrichedStandorte: EnrichedStandorte[] = crud.enriched.standorte;

  const neu = useMemo(
    () => enrichedStandorte
      .filter(s => (lookupKey(s.fields.bearbeitungsstatus) ?? 'neu') === 'neu')
      .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [enrichedStandorte],
  );
  const veraltet = useMemo(
    () => enrichedStandorte.filter(s => lookupKey(s.fields.bearbeitungsstatus) === 'veraltet'),
    [enrichedStandorte],
  );
  const aktiveKat = kategorien.filter(k => lookupKey(k.fields.status) !== 'inaktiv');

  const visible = useMemo(() => {
    if (filter === 'neu') return neu;
    if (filter === 'veraltet') return veraltet;
    return enrichedStandorte;
  }, [filter, neu, veraltet, enrichedStandorte]);

  const markers = useMemo<MapMarker[]>(
    () => visible.flatMap(s => {
      const geo = s.fields.position;
      if (!geo) return [];
      return [{
        id: `standort:${s.record_id}`,
        lat: geo.lat,
        long: geo.long,
        title: s.fields.titel ?? '—',
        subtitle: s.kategorieName || geo.info,
        tone: toneFor(lookupKey(s.fields.bearbeitungsstatus) ?? 'neu'),
      }];
    }),
    [visible],
  );

  const chartRows = useMemo<ChartRow<EnrichedStandorte>[]>(
    () => enrichedStandorte.map(s => ({ id: `standort:${s.record_id}`, data: s })),
    [enrichedStandorte],
  );

  const katSorted = useMemo(
    () => [...kategorien].sort((a, b) => {
      const ia = lookupKey(a.fields.status) === 'inaktiv' ? 1 : 0;
      const ib = lookupKey(b.fields.status) === 'inaktiv' ? 1 : 0;
      return ia - ib || (a.fields.bezeichnung ?? '').localeCompare(b.fields.bezeichnung ?? '');
    }),
    [kategorien],
  );
  const countPerKat = (id: string) =>
    enrichedStandorte.filter(s => s.fields.kategorie?.endsWith(id)).length;

  const titles = neu.map(s => s.fields.titel ?? '').filter(Boolean);
  const contextLine = enrichedStandorte.length === 0
    ? tx('Noch keine Standorte — melde den ersten oder teile den Link zum Formular.')
    : neu.length > 0
      ? tx`${namen(titles, 3)} wartet auf deine Prüfung.`
      : veraltet.length > 0
        ? tx`Alles geprüft — ${namen(veraltet.map(s => s.fields.titel ?? ''), 3)} ist als veraltet markiert.`
        : tx`Alles geprüft — ${countOf('standorte', enrichedStandorte.length, appLabel('standorte'))} im Atlas.`;

  const mapNotice = filter === 'neu' ? tx('Nur neue Meldungen') : filter === 'veraltet' ? tx('Nur veraltete Standorte') : null;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href="#/intents/standort-melden"><IconMapPinPlus size={16} className="shrink-0" />{tx('Standort melden')}</a>
          </Button>
          {neu.length > 0 && (
            <Button asChild variant="outline">
              <a href="#/intents/meldung-pruefen"><IconClipboardCheck size={16} className="shrink-0" />{tx('Meldung prüfen')}</a>
            </Button>
          )}
          {veraltet.length < enrichedStandorte.length && (
            <Button asChild variant="outline">
              <a href="#/intents/standort-veraltet-markieren">{tx('Als veraltet markieren')}</a>
            </Button>
          )}
        </div>
      </header>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Neu & ungeprüft')}
              value={neu.length}
              tone={neu.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'neu' ? null : 'neu'))}
              active={filter === 'neu'}
            />
            <StatStripItem
              title={tx('Veraltet')}
              value={veraltet.length}
              onClick={() => setFilter(f => (f === 'veraltet' ? null : 'veraltet'))}
              active={filter === 'veraltet'}
            />
            <StatStripItem
              title={tx('Aktive Kategorien')}
              value={`${aktiveKat.length} / ${kategorien.length}`}
              icon={<IconTags size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <div className="space-y-2">
            {mapNotice && <p className="text-sm text-muted-foreground">{mapNotice}</p>}
            <MapWidget
              markers={markers}
              legend={[
                { label: tx('Neu'), tone: 'warning' },
                { label: tx('Geprüft'), tone: 'success' },
                { label: tx('Veraltet'), tone: 'default' },
              ]}
              onMarkerClick={m => {
                const rec = enrichedStandorte.find(s => s.record_id === m.id.split(':')[1]);
                if (rec) crud.standorte.openDetail(rec);
              }}
              onMapPointClick={crud.standorte.canWrite ? async ({ lat, long }) => {
                const addr = await reverseGeocodeDetailed(lat, long);
                crud.standorte.openCreate({
                  position: { lat, long, info: addr.display },
                  strasse: addr.road,
                  hausnummer: addr.houseNumber,
                  postleitzahl: addr.postcode,
                  ort: addr.city,
                  bearbeitungsstatus: 'neu',
                });
              } : undefined}
            />
          </div>
        }
        aside={
          <>
            <WorkList
              title={tx('Neue Meldungen')}
              icon={<IconClipboardCheck size={16} />}
              items={neu.map(s => {
                const go = flowActionFor('standorte', 'bearbeitungsstatus', s.record_id, 'geprueft');
                return {
                  id: s.record_id,
                  title: s.fields.titel ?? '—',
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{tx('Neu')}</span>
                      <span className="text-muted-foreground"> · {s.kategorieName || '—'} · {formatDate(s.fields.entdeckt_am ?? s.createdat)}</span>
                    </>
                  ),
                  action: go ? { label: tx('Prüfen'), onClick: go } : undefined,
                };
              })}
              onItemClick={id => {
                const rec = enrichedStandorte.find(s => s.record_id === id);
                if (rec) crud.standorte.openDetail(rec);
              }}
              empty={{
                text: tx('Alle Meldungen sind geprüft.'),
                action: { label: tx('Standort melden'), onClick: () => { window.location.hash = '#/intents/standort-melden'; } },
              }}
            />
            <ChartWidget<EnrichedStandorte>
              title={tx('Standorte je Kategorie')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.kategorieName, label: tx('Kategorie') }}
            />
            <section className="rounded-[27px] bg-card p-5 shadow-lg overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <IconTags size={16} className="shrink-0" />
                  <span className="truncate">{appLabel('kategorien')}</span>
                </h2>
                {crud.kategorien.canWrite && (
                  <Button size="sm" variant="outline" onClick={() => crud.kategorien.openCreate({ status: 'aktiv' })}>
                    <IconPlus size={14} className="shrink-0" />{tx('Neue Kategorie')}
                  </Button>
                )}
              </div>
              {katSorted.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{tx('Lege die erste Kategorie an, z. B. „E-Auto-Ladestellen“.')}</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {katSorted.map(k => {
                    const inaktiv = lookupKey(k.fields.status) === 'inaktiv';
                    return (
                      <li key={k.record_id}>
                        <button
                          type="button"
                          onClick={() => crud.kategorien.openDetail(k)}
                          className="flex w-full min-h-11 items-center justify-between gap-3 py-2 text-left hover:bg-muted/50 transition-colors"
                        >
                          <span className="min-w-0 truncate text-sm font-medium">{k.fields.bezeichnung ?? '—'}</span>
                          <span className="flex shrink-0 items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <IconMapPin size={12} />{countPerKat(k.record_id)}
                            </span>
                            <span className={inaktiv ? 'font-medium text-muted-foreground' : 'font-medium text-emerald-600'}>
                              {inaktiv ? tx('Inaktiv') : tx('Aktiv')}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
