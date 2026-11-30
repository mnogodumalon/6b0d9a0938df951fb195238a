/**
 * Standort als veraltet markieren — 3-Schritt-Wizard.
 * Steps: 1) Geprüften Standort auswählen → 2) Grund in den Notizen festhalten → 3) Prüfen & als veraltet markieren.
 * Reads: standorte (titel, kategorie, ort, notizen). Writes: standorte (notizen, bearbeitungsstatus=veraltet via update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useStandortVeraltetMarkierenFlow } from '@/lib/journey/flows/StandortVeraltetMarkieren';
import { tx } from '@/i18n';

export default function StandortVeraltetMarkierenPage() {
  const [step, setStep] = useState(1);
  const flow = useStandortVeraltetMarkierenFlow({
    steps: { standorte: 1, notizen: 2 },
    items: {
      standorte: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [ctx.ref('kategorie'), fieldText(r, 'ort')].filter(Boolean).join(' · '),
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Standort als veraltet markieren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Markiere einen Standort, der nicht mehr existiert oder nicht mehr stimmt.'),
        needs: [tx('Der geprüfte Standort'), tx('Der Grund für die Markierung')],
      }}
    >
      <WizardStep label={tx('Standort')} description={tx('Welcher geprüfte Standort ist veraltet?')}>
        <EntitySelectStep
          {...flow.picks.standorte.select}
          {...flow.pick('standorte')}
          searchPlaceholder={tx('Titel oder Ort suchen …')}
        />
      </WizardStep>
      <WizardStep label={tx('Grund')} description={tx('Halte in den Notizen fest, warum der Standort veraltet ist.')} needs={['standorte']}>
        <div className="space-y-4">
          <Bound form={flow.forms.standorte} name="notizen" rows={4} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Dann markierst du den Standort als veraltet.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'bearbeitungsstatus', label: tx('Neuer Status'), value: tx('Veraltet') }]}
            confirmLabel={tx('Als veraltet markieren')}
            whatHappensNext={tx('Der Standort wird als veraltet gekennzeichnet; du kannst die Markierung direkt danach zurücknehmen.')}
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
            { label: tx('Meldung prüfen'), href: '#/intents/meldung-pruefen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
