import { PlanFixes } from "./PlanFixes";
import { SectionGrainient } from "./SectionGrainient";

export function PlanSection() {
  return (
    <section className="bp-sec bp-plan" id="plan" aria-labelledby="plan-h">
      <SectionGrainient />
      <div className="bp-shell bp-grid">
        <PlanFixes>
          <h2 id="plan-h" className="bp-plan-head">Planujemy stronę, zanim ją zaprojektujemy</h2>
          <p className="bp-lead">
            Większość stron dla małych firm powstaje bez planu: dobrze wygląda na prezentacji, a przez trzy lata nie
            przynosi zapytań. Zaczynamy od pytania, kto ma trafić na stronę z Google i co ma na niej zrobić.
          </p>
        </PlanFixes>
      </div>
    </section>
  );
}
