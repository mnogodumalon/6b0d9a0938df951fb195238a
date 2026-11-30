/**
 * Standort melden — 5-Schritt-Wizard mit Prüfung.
 * Steps: 1) Kategorie wählen → 2) Titel & Position → 3) Adresse → 4) Beschreibung, Notizen, Entdeckungsdatum
 *        → 5) Melder (optional) → 6) Prüfen & anlegen.
 * Reads: kategorien. Writes: standorte (Status wird vom System auf „Neu“ gesetzt).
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
import { useStandortMeldenFlow } from '@/lib/journey/flows/StandortMelden';
import { tx } from '@/i18n';

export default function StandortMeldenPage() {
  const [step, setStep] = useState(1);
  const flow = useStandortMeldenFlow({
    steps: {
      kategorie: 1,
      titel: 2, position: 2,
      strasse: 3, hausnummer: 3, postleitzahl: 3, ort: 3,
      beschreibung: 4, notizen: 4, entdeckt_am: 4,
      melder_vorname: 5, melder_nachname: 5, melder_email: 5,
    },
    items: {
      kategorie: r => ({
        id: r.id,
        title: fieldText(r, 'bezeichnung'),
        subtitle: fieldText(r, 'beschreibung') || undefined,
      }),
    },
  });
  const form = flow.forms.standorte;

  return (
    <IntentWizardShell
      title={tx('Standort melden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Erfasse einen entdeckten Standort mit Kategorie, Position und Adresse.'),
        needs: [tx('Kategorie'), tx('Position auf der Karte'), tx('Titel')],
      }}
    >
      <WizardStep label={tx('Kategorie')} description={tx('Zu welcher Kategorie gehört der Standort?')}>
        <EntitySelectStep
          {...flow.picks.kategorie.select}
          {...flow.pick('kategorie')}
          searchPlaceholder={tx('Kategorie suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Position')} description={tx('Gib dem Standort einen Titel und markiere die Position.')}>
        <div className="space-y-4">
          <Bound form={form} name="titel" />
          <Bound form={form} name="position" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Adresse')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Adresse')} description={tx('Ergänze Straße, Hausnummer, Postleitzahl und Ort.')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Bound form={form} name="strasse" />
            <Bound form={form} name="hausnummer" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <Bound form={form} name="postleitzahl" />
            <Bound form={form} name="ort" />
          </div>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Beschreibung')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Beschreibung')} description={tx('Beschreibe den Standort und wann du ihn entdeckt hast.')}>
        <div className="space-y-4">
          <Bound form={form} name="beschreibung" rows={4} />
          <Bound form={form} name="notizen" rows={3} />
          <Bound form={form} name="entdeckt_am" />
          <StepNav
            onBack={() => setStep(3)}
            onNext={() => flow.validateStep(4)}
            nextStepLabel={tx('Melder')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Melder')} description={tx('Optional: Wer hat den Standort gemeldet?')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={form} name="melder_vorname" />
            <Bound form={form} name="melder_nachname" />
          </div>
          <Bound form={form} name="melder_email" hint={tx('Für Rückfragen zur Meldung')} />
          <StepNav
            onBack={() => setStep(4)}
            onNext={() => flow.validateStep(5)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'bearbeitungsstatus', label: tx('Bearbeitungsstatus'), value: tx('Neu') }]}
            whatHappensNext={tx('Der Standort wird mit dem Status „Neu“ angelegt und kann anschließend geprüft werden.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          title={tx('Standort gemeldet')}
          whatHappensNext={tx('Der Standort steht jetzt zur Prüfung bereit.')}
          next={[
            { label: tx('Meldung prüfen'), href: '#/intents/meldung-pruefen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
