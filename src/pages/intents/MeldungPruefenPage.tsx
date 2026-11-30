/**
 * Meldung prüfen — 3-Schritt-Wizard.
 * Steps: 1) Neue Meldung wählen → 2) Angaben ansehen & Notizen ergänzen → 3) Prüfen & als geprüft markieren.
 * Reads: standorte (ungeprüfte Meldungen). Writes: standorte (update: notizen, bearbeitungsstatus=geprueft).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldLookup } from '@/lib/journey';
import { useMeldungPruefenFlow } from '@/lib/journey/flows/MeldungPruefen';
import { tx } from '@/i18n';

export default function MeldungPruefenPage() {
  const [step, setStep] = useState(1);
  const flow = useMeldungPruefenFlow({
    steps: { standorte: 1, notizen: 2 },
    items: {
      standorte: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [ctx.ref('kategorie'), fieldText(r, 'ort')].filter(Boolean).join(' · ') || undefined,
      }),
    },
    where: {
      standorte: r => {
        const key = fieldLookup(r, 'bearbeitungsstatus')?.key;
        return !key || key === 'neu';
      },
    },
  });

  const pickedId = flow.pick('standorte').selectedId;
  const picked = pickedId ? flow.picks.standorte.recordOf(pickedId) : undefined;
  const details: Array<{ label: string; value: string }> = picked
    ? [
        { label: tx('Titel'), value: fieldText(picked, 'titel') },
        { label: tx('Kategorie'), value: flow.picks.standorte.refLabel(picked, 'kategorie') ?? '' },
        { label: tx('Ort'), value: fieldText(picked, 'ort') },
        { label: tx('Entdeckt am'), value: fieldDate(picked, 'entdeckt_am') ?? '' },
        { label: tx('Beschreibung'), value: fieldText(picked, 'beschreibung') },
      ].filter(d => d.value)
    : [];

  return (
    <IntentWizardShell
      title={tx('Meldung prüfen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Prüfe eine neue Meldung, ergänze Notizen und setze sie auf „Geprüft“.'),
        needs: [tx('Eine neue, noch ungeprüfte Meldung')],
      }}
    >
      <WizardStep label={tx('Meldung')} description={tx('Welche neue Meldung möchtest du prüfen?')}>
        <EntitySelectStep
          {...flow.picks.standorte.select}
          {...flow.pick('standorte')}
          searchPlaceholder={tx('Titel oder Ort suchen …')}
          emptyText={tx('Es gibt keine ungeprüften Meldungen.')}
        />
      </WizardStep>

      <WizardStep label={tx('Angaben')} description={tx('Sieh dir die Meldung an und ergänze bei Bedarf Notizen.')} needs={['standorte']}>
        <div className="space-y-4">
          {details.length > 0 && (
            <dl className="grid grid-cols-1 gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
              {details.map(d => (
                <div key={d.label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{d.label}</dt>
                  <dd className="break-words text-sm text-foreground">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <Bound form={flow.forms.standorte} name="notizen" rows={4} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} needs={['standorte']}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'bearbeitungsstatus', label: tx('Neuer Status'), value: tx('Geprüft') }]}
            whatHappensNext={tx('Die Meldung wird auf „Geprüft“ gesetzt und deine Notizen werden gespeichert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Standort melden'), href: '#/intents/standort-melden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
