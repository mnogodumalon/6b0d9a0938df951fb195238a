import type { Kategorien, Standorte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface KategorienDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kategorien;
  /** 1:N „Standorte" (kategorie): VOLLE Liste — der Block filtert auf diesen Record. */
  standorteList: Standorte[];
  /** Zeilen-Klick → overlay.push auf das Standorte-Detail (nie der Edit-Dialog). */
  onOpenStandorte: (record: Standorte) => void;
  /** Kontextuelles „+": öffnet den Standorte-Dialog mit diesem Record vorgesetzt. */
  onAddStandorte?: () => void;
}

export function KategorienDetails({
  record,
  standorteList,
  onOpenStandorte,
  onAddStandorte,
}: KategorienDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('kategorien', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('kategorien', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kategorien', 'erfassungshinweise')} value={record.fields.erfassungshinweise} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kategorien', 'status')} value={record.fields.status} format="pill" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('standorte')}
        items={standorteList.filter(r => extractRecordId(r.fields.kategorie) === record.record_id)}
        map={r => ({ name: displayNameOf('standorte', r.fields as Record<string, unknown>) || appLabel('standorte'), meta: displayPart(r.fields.entdeckt_am) })}
        onOpen={onOpenStandorte}
        onAdd={onAddStandorte}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.KATEGORIEN} recordId={record.record_id} readOnly={!perms.canWrite('kategorien')} />
    </>
  );
}
