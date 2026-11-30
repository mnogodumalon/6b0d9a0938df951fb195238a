import type { EnrichedStandorte } from '@/types/enriched';
import type { Kategorien, Standorte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface StandorteMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichStandorte(
  standorte: Standorte[],
  maps: StandorteMaps
): EnrichedStandorte[] {
  return standorte.map(r => ({
    ...r,
    kategorieName: resolveDisplay(r.fields.kategorie, maps.kategorienMap, 'bezeichnung'),
  }));
}
