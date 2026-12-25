import { PageHeader } from '../components/PageHeader';
import { ORGANIZATION } from '../data/siteData';
import { usePageSeo } from '../lib/router';

export function PrivacyPolicyPage() {
  usePageSeo(
    'Politica de confidențialitate',
    'Informații despre protecția datelor cu caracter personal pe platforma Lumina Vie TV, administrată de Asociația Centru Creștin Hălmagiu.',
    '/politica-de-confidentialitate'
  );

  return (
    <div>
      <PageHeader
        kicker="Informații legale"
        title="Politica de confidențialitate"
        description={`Acest document descrie modul în care ${ORGANIZATION.legalName} respectă și protejează datele tale personale.`}
        breadcrumbLabel="Politica de confidențialitate"
      />

      <article className="mx-auto max-w-[820px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="space-y-8 text-[16px] leading-[1.78] text-[#2C323B]">
          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              1. Operatorul de date
            </h2>
            <p className="mt-3">
              Website-ul <strong>{ORGANIZATION.brandName}</strong> este administrat de{' '}
              <strong>{ORGANIZATION.legalName}</strong> (CUI {ORGANIZATION.cui}). Ne poți
              contacta pentru orice solicitare legată de confidențialitate la{' '}
              <a
                href={`mailto:${ORGANIZATION.email}`}
                className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                {ORGANIZATION.email}
              </a>{' '}
              sau la telefon{' '}
              <a href={ORGANIZATION.phoneHref} className="font-medium text-[#101D35] tabular-nums">
                {ORGANIZATION.phone}
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              2. Ce date colectăm
            </h2>
            <p className="mt-3">
              Colectăm doar datele pe care alegi să ni le transmiți în mod voluntar prin
              formularele de contact sau de înscriere pentru voluntariat (nume, adresă de
              email, număr de telefon, domeniul dorit și mesajul transmis).
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              3. Scopul utilizării datelor
            </h2>
            <p className="mt-3">
              Datele tale sunt utilizate exclusiv pentru a răspunde mesajelor primite, pentru
              a coordona activitățile de voluntariat și pentru comunicările directe solicitate
              de tine. Nu vindem, nu închiriem și nu transferăm datele tale către terți în
              scopuri comerciale.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              4. Donații și plăți
            </h2>
            <p className="mt-3">
              În prezent, donațiile se realizează prin transfer bancar direct către conturile
              oficiale ale asociației la {ORGANIZATION.bankName}. După activarea plăților cu
              cardul, procesarea se va face exclusiv prin furnizorul securizat Stripe, fără ca
              datele cardului să fie stocate pe serverele noastre.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              5. Drepturile tale
            </h2>
            <p className="mt-3">
              Conform legislației privind protecția datelor (GDPR), ai dreptul de acces,
              rectificare sau ștergere a datelor tale personale, precum și dreptul de a ne
              solicita restricționarea prelucrării, scriindu-ne la {ORGANIZATION.email}.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}

export function TermsPage() {
  usePageSeo(
    'Termeni și condiții',
    'Termenii și condițiile de utilizare a website-ului Lumina Vie TV, administrat de Asociația Centru Creștin Hălmagiu.',
    '/termeni-si-conditii'
  );

  return (
    <div>
      <PageHeader
        kicker="Informații legale"
        title="Termeni și condiții"
        description={`Condițiile de utilizare ale platformei ${ORGANIZATION.brandName}, administrată de ${ORGANIZATION.legalName}.`}
        breadcrumbLabel="Termeni și condiții"
      />

      <article className="mx-auto max-w-[820px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="space-y-8 text-[16px] leading-[1.78] text-[#2C323B]">
          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              1. Scopul platformei
            </h2>
            <p className="mt-3">
              Website-ul <strong>{ORGANIZATION.brandName}</strong> are scop informativ,
              educativ și misionar, oferind acces gratuit la prezentarea emisiunilor,
              programul TV, informațiile despre proiect și modalitățile de implicare sau
              susținere a lucrării.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              2. Accesibilitate gratuită
            </h2>
            <p className="mt-3">
              {ORGANIZATION.brandName} este gratuită pentru toată lumea și va rămâne gratuită.
              Donațiile sunt complet voluntare și nu condiționează accesul la emisiuni sau la
              conținutul publicat pe site.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              3. Proprietate intelectuală
            </h2>
            <p className="mt-3">
              Textele, identitatea vizuală, grafica și materialele video produse de{' '}
              {ORGANIZATION.brandName} aparțin {ORGANIZATION.legalName}. Preluarea sau
              distribuirea lor este permisă doar cu menționarea sursei și respectarea
              contextului original.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              4. Exactitatea informațiilor
            </h2>
            <p className="mt-3">
              Depunem eforturi constante pentru ca programul TV, datele bancare și informațiile
              de contact să fie actualizate și corecte. Pentru orice nelămurire, ne poți
              contacta la {ORGANIZATION.email} sau la {ORGANIZATION.phone}.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
