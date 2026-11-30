import { useMemo, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { IntentWizardShell, type WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useStepForm, useJourneySubmit, useRecordSearch, fieldText } from '@/lib/journey';
import { createPublicPort, type PublicJourneyPort } from '@/lib/journey/publicPort';
import { usePublicPage } from '@/lib/journey/usePublicPage';
import { tx } from '@/i18n';

const SLUG = 'standort-melden';
const DRAFT_KEY = 'standort-melden';

function MeldenFlow({ port }: { port: PublicJourneyPort }) {
  const [step, setStep] = useState(1);

  const f = useStepForm('standorte', {
    fields: ['kategorie', 'titel', 'position', 'strasse', 'hausnummer', 'postleitzahl', 'ort', 'beschreibung', 'notizen', 'entdeckt_am', 'melder_vorname', 'melder_nachname', 'melder_email'],
    steps: {
      kategorie: 1, titel: 2, position: 2, strasse: 2, hausnummer: 2, postleitzahl: 2, ort: 2,
      beschreibung: 2, notizen: 2, entdeckt_am: 2, melder_vorname: 2, melder_nachname: 2, melder_email: 2,
    },
    required: { kategorie: true, titel: true, position: true },
    autoComplete: true,
  });

  const kategorien = useRecordSearch(port, 'kategorien', {
    searchFields: ['bezeichnung', 'beschreibung', 'erfassungshinweise'],
    toItem: r => ({
      id: r.id,
      title: fieldText(r, 'bezeichnung'),
      subtitle: fieldText(r, 'erfassungshinweise') || fieldText(r, 'beschreibung') || undefined,
    }),
  });

  const submit = useJourneySubmit(
    port,
    [{ key: 'standort', entity: 'standorte', form: f, primary: true }],
    { draftKey: DRAFT_KEY },
  );

  const steps: WizardStep[] = [
    { label: tx('Kategorie'), heading: tx('Was hast du entdeckt?'), description: tx('Wähle die passende Kategorie.') },
    { label: tx('Details'), heading: tx('Beschreibe den Standort'), description: tx('Setze die Position auf der Karte und ergänze, was du weißt.') },
    { label: tx('Prüfen') },
  ];

  const pickedId = f.get('kategorie');
  const picked = typeof pickedId === 'string' && pickedId ? kategorien.recordOf(pickedId) : undefined;
  const hinweise = picked ? fieldText(picked, 'erfassungshinweise') : '';

  if (submit.result) {
    return (
      <div data-journey-success="">
        <SuccessStep
          result={submit.result}
          forms={[f]}
          submit={submit}
          title={tx('Danke für deine Meldung')}
          whatHappensNext={tx('Wir prüfen den Standort und melden uns bei Rückfragen.')}
          restartLabel={tx('Weiteren Standort melden')}
        />
      </div>
    );
  }

  return (
    <IntentWizardShell
      steps={steps}
      currentStep={step}
      onStepChange={setStep}
      back={false}
      forms={[f]}
      draftKey={DRAFT_KEY}
    >
      {step === 1 && (
        <>
          <EntitySelectStep
            {...kategorien.select}
            selectedId={typeof pickedId === 'string' ? pickedId : null}
            onSelect={id => f.set('kategorie', id, kategorien.labelOf(id))}
            id={f.fieldId('kategorie')}
            invalid={!!f.error('kategorie')}
            avatar="none"
            columns={1}
          />
          <StepNav
            hideBack
            onNext={() => f.validate(['kategorie'])}
            nextStepLabel={tx('Details')}
          />
        </>
      )}
      {step === 2 && (
        <div className="space-y-4">
          {hinweise && (
            <div className="rounded-xl border border-border bg-muted/50 p-3 text-sm">
              <p className="font-medium">{tx('Hinweise zur Erfassung')}</p>
              <p className="mt-1 whitespace-pre-line text-muted-foreground">{hinweise}</p>
            </div>
          )}
          <Bound form={f} name="titel" />
          <Bound form={f} name="position" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Bound form={f} name="strasse" className="sm:col-span-2" />
            <Bound form={f} name="hausnummer" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Bound form={f} name="postleitzahl" />
            <Bound form={f} name="ort" className="sm:col-span-2" />
          </div>
          <Bound form={f} name="beschreibung" />
          <Bound form={f} name="notizen" />
          <Bound form={f} name="entdeckt_am" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={f} name="melder_vorname" />
            <Bound form={f} name="melder_nachname" />
          </div>
          <Bound form={f} name="melder_email" hint={tx('Optional — nur für Rückfragen.')} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => f.validate(['titel', 'position'])}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      )}
      {step === 3 && (
        <SummaryStep
          forms={[f]}
          submit={submit}
          whatHappensNext={tx('Deine Meldung wird mit dem Status „Neu“ gespeichert und von uns geprüft.')}
        />
      )}
    </IntentWizardShell>
  );
}

export default function StandortMelden() {
  const p = usePublicPage(SLUG);
  const port = useMemo(() => (p.cfg && p.page ? createPublicPort(p.cfg, p.page) : null), [p.cfg, p.page]);

  if (p.status === 'loading') return <PublicShell loading />;
  if (!port) return <PublicShell unavailable />;

  return (
    <PublicShell title={p.title || tx('Standort melden')} description={p.description || tx('Du hast einen Standort entdeckt? Trage ihn hier ein.')}>
      <MeldenFlow port={port} />
    </PublicShell>
  );
}
