import { PageHeader } from '../components/PageHeader';
import { ORGANIZATION } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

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
              <strong>{ORGANIZATION.legalName}</strong> (CUI {ORGANIZATION.cui}, sediul social:{' '}
              {ORGANIZATION.address}). Ne poți contacta pentru orice solicitare legată de
              confidențialitate la{' '}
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
              formularele de contact, înscriere pentru voluntariat, cereri de rugăciune (private
              implicit, niciodată publicate), mărturii (publicate doar după aprobare
              administrativă, fără date de contact) sau comentarii cu autentificare Google
              (nume, adresă de email, număr de telefon, domeniul dorit și mesajul transmis).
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
              Donațiile se realizează prin transfer bancar direct către conturile oficiale ale
              asociației la {ORGANIZATION.bankName} sau online cu cardul prin procesatorul
              securizat <strong>Stripe</strong>. Datele cardului sunt prelucrate exclusiv de
              Stripe, în conformitate cu standardele PCI-DSS și 3D Secure, și nu sunt stocate
              pe serverele noastre.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              5. Drepturile tale
            </h2>
            <p className="mt-3">
              Conform legislației privind protecția datelor (GDPR), ai dreptul de acces,
              rectificare, ștergere, restricționare, portabilitate și opoziție, scriindu-ne la{' '}
              {ORGANIZATION.email}, precum și dreptul de a depune plângere la{' '}
              <a
                href="https://www.dataprotection.ro/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                ANSPDCP
              </a>
              . Consultă și pagina completă{' '}
              <Link
                to="/legal"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                Legal, Disclaimer și GDPR
              </Link>
              .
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
              Website-ul <strong>{ORGANIZATION.brandName}</strong> este administrat de{' '}
              <strong>{ORGANIZATION.legalName}</strong> (CUI {ORGANIZATION.cui}, sediul social:{' '}
              {ORGANIZATION.address}) și are scop informativ, educativ și misionar, oferind
              acces gratuit la prezentarea emisiunilor, programul TV, informațiile despre
              proiect și modalitățile de implicare sau susținere a lucrării.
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

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              5. Politica de livrare / prestare
            </h2>
            <p className="mt-3">
              Sumele achitate prin intermediul platformei reprezintă donații voluntare pentru
              susținerea activității non-profit a <strong>{ORGANIZATION.legalName}</strong>{' '}
              ({ORGANIZATION.brandName}). Pentru donații nu se aplică livrarea fizică de bunuri.
              Confirmarea electronică a tranzacției se transmite pe adresa de email furnizată de
              donator imediat după autorizarea plății de către procesatorul Stripe.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              6. Politica de anulare și rambursare
            </h2>
            <p className="mt-3">
              Donațiile sunt contribuții voluntare și, în mod obișnuit, sunt nerambursabile. În
              situația unei erori tehnice (de exemplu, debitare dublă sau introducerea accidentală
              a unei sume eronate), donatorul poate solicita anularea și returnarea sumei în
              termen de 14 zile calendaristice printr-un email trimis la{' '}
              <a
                href={`mailto:${ORGANIZATION.email}`}
                className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                {ORGANIZATION.email}
              </a>
              , precizând data, suma și referința tranzacției. După verificare, suma este
              returnată pe același card utilizat la plată într-un interval de 48 de ore până la
              30 de zile lucrătoare, în funcție de banca emitentă.
            </p>
          </section>

          <section>
            <h2 className="text-[21px] font-semibold text-[#101D35]">
              7. Soluționarea alternativă a litigiilor
            </h2>
            <p className="mt-3">
              Pentru orice sesizare legată de tranzacțiile online, ne poți scrie la{' '}
              {ORGANIZATION.email}. Informații oficiale privind soluționarea alternativă și
              online a litigiilor sunt disponibile pe{' '}
              <a
                href="https://anpc.ro/ce-este-sal/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                ANPC – SAL
              </a>{' '}
              și pe{' '}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-4"
              >
                platforma europeană SOL
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
