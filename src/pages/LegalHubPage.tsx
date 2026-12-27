import {
  AlertTriangle,
  Cookie,
  Copyright,
  FileText,
  HeartHandshake,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { EXTERNAL_LIVE_TV, ORGANIZATION } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

const LAST_UPDATED_LABEL = 'Decembrie 2026';

const LEGAL_SECTIONS = [
  { id: 'operator', label: 'Operator' },
  { id: 'disclaimer', label: 'Disclaimer' },
  { id: 'drepturi-autor', label: 'Drepturi de autor' },
  { id: 'gdpr', label: 'GDPR & Date personale' },
  { id: 'rugaciune-marturii', label: 'Rugăciune & Mărturii' },
  { id: 'cookie-uri', label: 'Cookie-uri' },
  { id: 'donatii', label: 'Donații & Rambursări' },
  { id: 'aplicatie-apk', label: 'Aplicația Android' },
  { id: 'litigii', label: 'Litigii & Lege' },
];

export function LegalHubPage() {
  usePageSeo(
    'Legal, Disclaimer și GDPR – Lumina Vie TV',
    'Informații legale complete pentru luminavietv.ro: operator de date, disclaimer, protecția datelor (GDPR / ANSPDCP), drepturi de autor, procedură de retragere, cookie-uri și donații.',
    '/legal'
  );

  return (
    <div>
      <PageHeader
        kicker="Centru legal & transparență"
        title="Legal, Disclaimer și GDPR"
        description={`Toate informațiile legale, regulile de confidențialitate, atribuirea drepturilor de autor și condițiile de utilizare ale platformei ${ORGANIZATION.brandName}.`}
        breadcrumbLabel="Legal"
      />

      {/* Navigare rapidă pe secțiuni */}
      <nav
        aria-label="Cuprins informații legale"
        className="border-b border-[#E6E3DC] bg-[#F5F3EE]/80"
      >
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center gap-2 px-4 py-4 sm:px-6 lg:px-8">
          {LEGAL_SECTIONS.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="rounded-md border border-[#E6E3DC] bg-white px-3 py-1.5 text-[13px] font-medium text-[#101D35] transition-colors hover:border-[#C8A96B] hover:text-[#CC6F3E]"
            >
              {sec.label}
            </a>
          ))}
        </div>
      </nav>

      <article className="mx-auto max-w-[920px] px-5 py-12 sm:px-8 sm:py-16">
        <p className="mb-10 rounded-lg border border-[#E6E3DC] bg-white px-4 py-3 text-[13.5px] text-[#5B6270]">
          Ultima actualizare: <strong className="text-[#101D35]">{LAST_UPDATED_LABEL}</strong> ·
          Documente dedicate:{' '}
          <Link
            to="/politica-de-confidentialitate"
            className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
          >
            Politica de confidențialitate
          </Link>{' '}
          și{' '}
          <Link
            to="/termeni-si-conditii"
            className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
          >
            Termeni și condiții
          </Link>
          .
        </p>

        <div className="space-y-10 text-[15.5px] leading-[1.78] text-[#2C323B]">
          {/* 1. Operator */}
          <section
            id="operator"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <FileText className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                1. Identitatea operatorului
              </h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[14px]">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
                  Denumire legală
                </p>
                <p className="mt-1 font-semibold text-[#101D35]">{ORGANIZATION.legalName}</p>
              </div>
              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[14px]">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
                  Cod de identificare fiscală (CUI)
                </p>
                <p className="mt-1 font-semibold tabular-nums text-[#101D35]">
                  {ORGANIZATION.cui}
                </p>
              </div>
              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[14px] sm:col-span-2">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
                  Sediul social
                </p>
                <p className="mt-1 font-semibold text-[#101D35]">{ORGANIZATION.address}</p>
              </div>
              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[14px]">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
                  Email oficial & solicitări GDPR
                </p>
                <a
                  href={`mailto:${ORGANIZATION.email}`}
                  className="mt-1 inline-block font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                >
                  {ORGANIZATION.email}
                </a>
              </div>
              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[14px]">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
                  Telefon / WhatsApp
                </p>
                <a
                  href={ORGANIZATION.phoneHref}
                  className="mt-1 inline-block font-semibold tabular-nums text-[#101D35]"
                >
                  {ORGANIZATION.phone}
                </a>
              </div>
            </div>
          </section>

          {/* 2. Disclaimer */}
          <section
            id="disclaimer"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-[#8E6F35]">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                2. Disclaimer (Limitarea răspunderii)
              </h2>
            </div>
            <ul className="mt-4 list-disc space-y-2.5 pl-5">
              <li>
                <strong>Scop informativ și spiritual:</strong> Conținutul publicat pe{' '}
                <strong>{ORGANIZATION.website}</strong> (emisiuni, studii biblice, devoționale,
                articole de știri, mărturii) are caracter exclusiv religios, educativ, cultural și
                informativ.
              </li>
              <li>
                <strong>Nu reprezintă sfat medical, psihologic, juridic sau financiar:</strong>{' '}
                Nicio învățătură, rugăciune sau mărturie prezentată pe site nu înlocuiește
                consultul, diagnosticul sau tratamentul recomandat de medici, psihologi, avocați
                ori alți specialiști autorizați.
              </li>
              <li>
                <strong>Opiniile invitaților și ale terților:</strong> Declarațiile, mărturiile
                și punctele de vedere exprimate de invitați, autori externi sau în știrile citate
                aparțin exclusiv autorilor respectivi și nu angajează juridic{' '}
                {ORGANIZATION.legalName}.
              </li>
              <li>
                <strong>Stadiul postului TV:</strong> Postul propriu {ORGANIZATION.brandName} se
                află în curs de construcție; programul TV afișat are caracter orientativ și poate
                suferi modificări fără notificare prealabilă.
              </li>
              <li>
                <strong>Linkuri și servicii externe:</strong> Nu controlăm și nu garantăm
                disponibilitatea permanentă, politicile sau conținutul site-urilor externe spre
                care facem trimitere.
              </li>
            </ul>
          </section>

          {/* 3. Drepturi de autor & notice and takedown */}
          <section
            id="drepturi-autor"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <Copyright className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                3. Drepturi de autor, surse externe și procedură de retragere
              </h2>
            </div>
            <div className="mt-4 space-y-3.5">
              <p>
                <strong>Conținut propriu:</strong> Textele originale, identitatea vizuală, grafica
                și materialele realizate de {ORGANIZATION.brandName} aparțin{' '}
                {ORGANIZATION.legalName} și sunt protejate conform Legii nr. 8/1996 privind
                dreptul de autor și drepturile conexe.
              </p>
              <p>
                <strong>Studii Biblice (BibleTalk.tv):</strong> Materialele din secțiunea{' '}
                <Link
                  to="/studii-biblice"
                  className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                >
                  Studii Biblice
                </Link>{' '}
                provin de la{' '}
                <a
                  href="https://bibletalk.tv/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                >
                  BibleTalk.tv
                </a>{' '}
                și sunt atribuite sub licența{' '}
                <a
                  href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                >
                  Creative Commons CC BY-NC-SA 4.0
                </a>
                . Videoclipurile NU sunt descărcate, copiate sau găzduite pe serverele noastre și
                sunt redate exclusiv din sursa oficială, fără eliminarea elementelor playerului
                original.
              </p>
              <p>
                <strong>Transmisiune externă live ({EXTERNAL_LIVE_TV.channelName}):</strong>{' '}
                Playerul live extern încorporează direct cadrul oficial al furnizorului{' '}
                <a
                  href={EXTERNAL_LIVE_TV.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                >
                  {EXTERNAL_LIVE_TV.sourceDomain}
                </a>{' '}
                ({EXTERNAL_LIVE_TV.broadcasterName}), fără copiere, proxying, stocare sau
                retransmisie proprie. Toate drepturile și mărcile aparțin exclusiv deținătorului.
              </p>
              <p>
                <strong>YouTube și surse de știri:</strong> Clipurile video YouTube sunt redate
                exclusiv prin playerul oficial YouTube IFrame API. Articolele din secțiunea Știri
                menționează întotdeauna sursa originală cu link direct către publicația inițială.
              </p>
              <div className="rounded-lg border border-[#C8A96B]/50 bg-[#FCF9F2] p-4 text-[14.5px]">
                <p className="font-semibold text-[#101D35]">
                  Procedură rapidă de retragere (Notice &amp; Takedown)
                </p>
                <p className="mt-1 text-[#4E3E1F]">
                  Dacă ești titularul drepturilor de autor sau reprezentantul legal al unui
                  material afișat pe {ORGANIZATION.brandName} și dorești modificarea atribuirii
                  sau eliminarea imediată a acestuia, scrie-ne la{' '}
                  <a
                    href={`mailto:${ORGANIZATION.email}`}
                    className="font-semibold text-[#101D35] underline underline-offset-2"
                  >
                    {ORGANIZATION.email}
                  </a>{' '}
                  indicând linkul paginii. Solicitările legitime sunt tratate cu prioritate și
                  remediate în cel mai scurt timp.
                </p>
              </div>
            </div>
          </section>

          {/* 4. GDPR */}
          <section
            id="gdpr"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                4. Protecția datelor personale (GDPR – Regulamentul UE 2016/679)
              </h2>
            </div>
            <div className="mt-4 space-y-4">
              <p>
                Respectăm principiile GDPR (legalitate, transparență, minimizare, securitate și
                limitarea stocării). Nu vindem, nu închiriem și nu folosim datele tale în scopuri
                de publicitate comercială.
              </p>

              <div className="space-y-2">
                <h3 className="font-semibold text-[#101D35]">
                  Ce date colectăm și în ce temei legal
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Contact și voluntariat:</strong> nume, email, telefon, mesaj (temei:
                    consimțământ / demersuri la cererea persoanei vizate, art. 6 alin. 1 lit. a
                    și b GDPR).
                  </li>
                  <li>
                    <strong>Comentarii la știri (Google Sign-In):</strong> nume public și poză
                    de profil din contul Google, exclusiv pentru identificarea autorului și
                    moderarea anti-abuz (temei: consimțământ și interes legitim).
                  </li>
                  <li>
                    <strong>Donații online:</strong> procesate securizat prin{' '}
                    <strong>Stripe</strong> (datele cardului nu ajung și nu sunt stocate pe
                    serverele noastre). Datele financiar-contabile sunt păstrate strict pe durata
                    prevăzută de legislația fiscală din România (temei: obligație legală, art. 6
                    alin. 1 lit. c GDPR).
                  </li>
                  <li>
                    <strong>Securitate tehnică anti-spam:</strong> limitarea temporară în
                    memorie a numărului de cereri repetate pentru prevenirea abuzurilor (temei:
                    interes legitim, art. 6 alin. 1 lit. f GDPR).
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-[#101D35]">
                  Drepturile tale conform GDPR
                </h3>
                <p>
                  Ai dreptul de <strong>acces</strong>, <strong>rectificare</strong>,{' '}
                  <strong>ștergere („dreptul de a fi uitat”)</strong>,{' '}
                  <strong>restricționare a prelucrării</strong>,{' '}
                  <strong>portabilitate</strong>, <strong>opoziție</strong>,{' '}
                  <strong>retragere a consimțământului</strong> în orice moment și dreptul de a
                  nu face obiectul unei decizii bazate exclusiv pe prelucrare automată. Pentru
                  exercitarea oricărui drept, trimite un email la{' '}
                  <a
                    href={`mailto:${ORGANIZATION.email}`}
                    className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                  >
                    {ORGANIZATION.email}
                  </a>
                  . Răspundem în termen de cel mult 30 de zile.
                </p>
              </div>

              <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-4 text-[14px]">
                <p className="font-semibold text-[#101D35]">
                  Autoritatea de supraveghere din România (ANSPDCP)
                </p>
                <p className="mt-1 text-[#5B6270]">
                  Dacă consideri că drepturile tale nu au fost respectate, ai dreptul să depui o
                  plângere la{' '}
                  <a
                    href="https://www.dataprotection.ro/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                  >
                    Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter
                    Personal (ANSPDCP)
                  </a>
                  , Bd. G-ral Gheorghe Magheru nr. 28–30, Sector 1, București.
                </p>
              </div>
            </div>
          </section>

          {/* 5. Rugăciune și Mărturii */}
          <section
            id="rugaciune-marturii"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <HeartHandshake className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                5. Confidențialitatea cererilor de rugăciune și a mărturiilor
              </h2>
            </div>
            <ul className="mt-4 list-disc space-y-2 pl-5">
              <li>
                <strong>Cererile de rugăciune sunt strict private implicit:</strong> Nicio cerere
                de rugăciune nu este publicată vreodată pe site. Mesajul poate fi citit exclusiv
                de administratorul autorizat pentru slujirea de rugăciune.
              </li>
              <li>
                <strong>Mărturiile necesită aprobare administrativă:</strong> Textul trimis nu
                apare public până nu este verificat și aprobat manual. Administratorul poate
                anonimiza numele sau edita detaliile sensibile înainte de publicare.
              </li>
              <li>
                <strong>Fără expunerea datelor de contact:</strong> Emailul și telefonul sunt
                opționale și nu sunt returnate sau afișate niciodată pe pagina publică.
              </li>
              <li>
                <strong>Opțiune anonimă și ștergere:</strong> Poți trimite orice mesaj anonim și
                poți cere oricând ștergerea definitivă a înregistrării la {ORGANIZATION.email}.
              </li>
            </ul>
          </section>

          {/* 6. Cookie-uri */}
          <section
            id="cookie-uri"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F2F0EA] text-[#8E6F35]">
                <Cookie className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                6. Politica de cookie-uri și stocare locală
              </h2>
            </div>
            <p className="mt-4">
              {ORGANIZATION.brandName} <strong>nu folosește cookie-uri de urmărire
              publicitară</strong>, pixeli de remarketing sau rețele de profilare comercială.
              Folosim doar elemente tehnice strict necesare (de exemplu, preferințe locale de
              interfață în browser). Atunci când alegi să redai conținut încorporat de la terți
              (<strong>YouTube</strong>, <strong>Rapture Ready TV</strong>), te conectezi prin{' '}
              <strong>Google</strong> sau efectuezi o donație prin <strong>Stripe</strong>,
              acești furnizori pot seta propriile cookie-uri tehnice sau de securitate conform
              politicilor lor.
            </p>
          </section>

          {/* 7. Donații și rambursări */}
          <section
            id="donatii"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F2F0EA] text-[#8E6F35]">
                <Lock className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                7. Donații, livrare digitală și rambursări
              </h2>
            </div>
            <p className="mt-4">
              Toate plățile efectuate pe{' '}
              <Link
                to="/doneaza"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
              >
                {ORGANIZATION.website}doneaza
              </Link>{' '}
              reprezintă donații voluntare pentru susținerea activității non-profit a{' '}
              <strong>{ORGANIZATION.legalName}</strong>. Nu există livrare fizică de bunuri.
              Accesul la site și emisiuni este și rămâne complet gratuit. În caz de eroare tehnică
              (debitare dublă sau sumă greșită), poți solicita rambursarea în termen de 14 zile
              calendaristice la {ORGANIZATION.email}, precizând data, suma și referința plății;
              returnarea se efectuează pe același card în 48 de ore până la 30 de zile
              lucrătoare, în funcție de banca emitentă.
            </p>
          </section>

          {/* 8. Aplicația Android APK */}
          <section
            id="aplicatie-apk"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F2F0EA] text-[#8E6F35]">
                <Smartphone className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                8. Aplicația Android (APK)
              </h2>
            </div>
            <p className="mt-4">
              Aplicația mobilă oferită gratuit pe pagina{' '}
              <Link
                to="/aplicatie"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
              >
                /aplicatie
              </Link>{' '}
              este furnizată „ca atare”, pentru dispozitive Android 8.0 sau mai noi. Recomandăm
              descărcarea exclusiv de pe site-ul oficial <strong>luminavietv.ro</strong>.
            </p>
          </section>

          {/* 9. Litigii și lege */}
          <section
            id="litigii"
            className="scroll-mt-[84px] rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <Scale className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-[23px] font-medium text-[#101D35]">
                9. Soluționarea litigiilor și legea aplicabilă
              </h2>
            </div>
            <p className="mt-4">
              Acești termeni sunt guvernați de legislația din România și din Uniunea Europeană.
              Orice neînțelegere va fi abordată mai întâi pe cale amiabilă, prin email la{' '}
              <a
                href={`mailto:${ORGANIZATION.email}`}
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
              >
                {ORGANIZATION.email}
              </a>
              . Informații oficiale privind soluționarea alternativă și online a litigiilor sunt
              disponibile pe{' '}
              <a
                href="https://anpc.ro/ce-este-sal/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
              >
                ANPC – SAL
              </a>{' '}
              și{' '}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
              >
                Platforma Europeană SOL
              </a>
              .
            </p>
          </section>

          {/* Contact direct & mențiune de transparență */}
          <div className="rounded-xl bg-[#101D35] p-6 text-white sm:p-7">
            <div className="flex items-start gap-3">
              <Mail className="mt-1 h-5 w-5 shrink-0 text-[#C8A96B]" />
              <div>
                <h2 className="font-serif text-[21px] font-medium">
                  Întrebări legale sau solicitări de ștergere a datelor?
                </h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/80">
                  Scrie-ne oricând la{' '}
                  <a
                    href={`mailto:${ORGANIZATION.email}`}
                    className="font-semibold text-[#C8A96B] underline underline-offset-2 hover:text-white"
                  >
                    {ORGANIZATION.email}
                  </a>{' '}
                  sau sună la{' '}
                  <a href={ORGANIZATION.phoneHref} className="font-semibold text-white">
                    {ORGANIZATION.phone}
                  </a>
                  .
                </p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-white/60">
                  Mențiune: acest text este un cadru informativ complet redactat cu bună-credință
                  pentru funcționalitățile curente ale platformei. Pentru situații juridice
                  particulare (de exemplu, autorizări audiovizuale CNA la momentul lansării
                  emisiei proprii TV sau fiscalitatea donațiilor), recomandăm consultarea unui
                  avocat sau consultant autorizat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
