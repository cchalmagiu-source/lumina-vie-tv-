import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HeartHandshake,
  Lock,
  Quote,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ORGANIZATION } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';
import {
  PublicTestimonyItem,
  SubmissionType,
  fetchPublicTestimonies,
  submitPrayerOrTestimony,
} from '../services/prayerTestimoniesApi';

const MAX_MESSAGE_LENGTH = 2500;

function formatRomanianDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Bucharest',
  }).format(date);
}

export function PrayerTestimoniesPage() {
  usePageSeo(
    'Cereri de rugăciune și mărturii',
    'Trimite o cerere de rugăciune privată sau împărtășește o mărturie despre lucrarea lui Dumnezeu. Protecție a datelor personale și aprobare administrativă înainte de publicare.',
    '/rugaciune-si-marturii'
  );

  const formRef = useRef<HTMLDivElement | null>(null);

  const [type, setType] = useState<SubmissionType>('prayer');
  const [anonymous, setAnonymous] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot invizibil

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [lastSubmittedType, setLastSubmittedType] = useState<SubmissionType>('prayer');

  const [testimonies, setTestimonies] = useState<PublicTestimonyItem[]>([]);
  const [loadingTestimonies, setLoadingTestimonies] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicTestimonies()
      .then((res) => {
        if (active) setTestimonies(res.items);
      })
      .catch(() => {
        if (active) setTestimonies([]);
      })
      .finally(() => {
        if (active) setLoadingTestimonies(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 15) {
      setError('Te rugăm să scrii cel puțin 15 caractere în mesajul tău.');
      return;
    }

    if (!privacyConsent) {
      setError(
        'Pentru a proteja datele tale personale, te rugăm să bifezi acordul de confidențialitate.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPrayerOrTestimony({
        type,
        anonymous,
        displayName: anonymous ? '' : displayName.trim(),
        title: title.trim(),
        message: trimmedMsg,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        privacyConsent,
        website,
      });

      setLastSubmittedType(result.type);
      setSuccessMessage(result.message);
      setDisplayName('');
      setTitle('');
      setMessage('');
      setContactEmail('');
      setContactPhone('');
      setPrivacyConsent(false);
      setAnonymous(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nu am putut trimite mesajul. Te rugăm să încerci din nou.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const switchToTestimonyForm = () => {
    setType('testimony');
    setSuccessMessage(null);
    setError(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <PageHeader
        kicker="Rugăciune și Mărturii"
        title="Cereri de rugăciune și mărturii"
        description="Împărtășește-ne nevoia ta de rugăciune în deplină confidențialitate sau trimite o mărturie despre modul în care Dumnezeu a lucrat în viața ta."
        breadcrumbLabel="Rugăciune și Mărturii"
      />

      {/* Principii de confidențialitate și moderare */}
      <section className="border-b border-[#E6E3DC] bg-[#F5F3EE]/70">
        <div className="mx-auto grid max-w-[1380px] gap-4 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3.5 rounded-lg border border-[#E6E3DC] bg-white/90 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[14.5px] font-semibold text-[#101D35]">
                Cererile de rugăciune sunt private implicit
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#5B6270]">
                Nicio cerere de rugăciune nu este publicată pe site. Mesajele ajung exclusiv la
                echipa Lumina Vie TV pentru a fi purtate în rugăciune.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-lg border border-[#E6E3DC] bg-white/90 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#8E6F35]/12 text-[#8E6F35]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[14.5px] font-semibold text-[#101D35]">
                Protecția datelor și aprobare administrativă
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#5B6270]">
                Mărturiile apar public doar după verificare și aprobare administrativă. Emailul și
                telefonul nu sunt afișate niciodată publicului.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Conținut principal: Formular + Mărturii aprobate */}
      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Coloana stângă: Formular */}
          <div ref={formRef} className="lg:col-span-7">
            <div className="rounded-xl border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.18)] sm:p-8">
              <div className="border-b border-[#E6E3DC] pb-5">
                <p className="text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                  Trimite un mesaj
                </p>
                <h2 className="mt-1 font-serif text-[26px] font-medium leading-tight text-[#101D35] sm:text-[28px]">
                  Cum ne putem ruga sau bucura împreună cu tine?
                </h2>
              </div>

              {/* Selector simplu tip mesaj */}
              <div
                role="tablist"
                aria-label="Tipul mesajului"
                className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={type === 'prayer'}
                  onClick={() => {
                    setType('prayer');
                    setError(null);
                    setSuccessMessage(null);
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-left transition-all ${
                    type === 'prayer'
                      ? 'border-[#101D35] bg-[#101D35] text-white shadow-[0_8px_20px_-12px_rgba(16,29,53,0.55)]'
                      : 'border-[#E6E3DC] bg-[#FAFAF8] text-[#101D35] hover:border-[#C8A96B]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                      type === 'prayer'
                        ? 'bg-white/12 text-[#C8A96B]'
                        : 'bg-[#101D35]/8 text-[#101D35]'
                    }`}
                  >
                    <HeartHandshake className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">
                      Cerere de rugăciune
                    </span>
                    <span
                      className={`mt-0.5 block text-[12.5px] ${
                        type === 'prayer' ? 'text-white/75' : 'text-[#5B6270]'
                      }`}
                    >
                      Privată implicit · nu se publică
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={type === 'testimony'}
                  onClick={() => {
                    setType('testimony');
                    setError(null);
                    setSuccessMessage(null);
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-left transition-all ${
                    type === 'testimony'
                      ? 'border-[#101D35] bg-[#101D35] text-white shadow-[0_8px_20px_-12px_rgba(16,29,53,0.55)]'
                      : 'border-[#E6E3DC] bg-[#FAFAF8] text-[#101D35] hover:border-[#C8A96B]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                      type === 'testimony'
                        ? 'bg-white/12 text-[#C8A96B]'
                        : 'bg-[#8E6F35]/12 text-[#8E6F35]'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">Mărturie</span>
                    <span
                      className={`mt-0.5 block text-[12.5px] ${
                        type === 'testimony' ? 'text-white/75' : 'text-[#5B6270]'
                      }`}
                    >
                      Publicată doar după aprobare admin
                    </span>
                  </span>
                </button>
              </div>

              {/* Informare contextuală clară */}
              <div
                className={`mt-5 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-[13.5px] leading-relaxed ${
                  type === 'prayer'
                    ? 'border-[#101D35]/15 bg-[#F5F7FA] text-[#1D2D49]'
                    : 'border-[#C8A96B]/45 bg-[#FCF9F2] text-[#4E3E1F]'
                }`}
              >
                {type === 'prayer' ? (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#101D35]" />
                ) : (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                )}
                <span>
                  {type === 'prayer'
                    ? 'Cererea ta de rugăciune este confidențială în mod implicit. Nu va apărea niciodată pe site și va fi citită doar de echipa de slujire.'
                    : 'Mărturia trimisă rămâne în așteptare până când un administrator o verifică și o aprobă pentru publicare. Poți alege să fie semnată anonim.'}
                </span>
              </div>

              {successMessage ? (
                <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/80 p-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <div>
                      <h3 className="font-serif text-[20px] font-medium text-emerald-950">
                        {lastSubmittedType === 'prayer'
                          ? 'Cererea a fost primită în mod privat'
                          : 'Mărturia a fost trimisă spre verificare'}
                      </h3>
                      <p className="mt-1.5 text-[14.5px] leading-relaxed text-emerald-900/90">
                        {successMessage}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSuccessMessage(null)}
                        className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-md border border-emerald-300 bg-white px-4 text-[13.5px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-100/60"
                      >
                        Trimite un alt mesaj
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                  {/* Câmp honeypot invizibil împotriva spam-ului */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="pt-website">Website</label>
                    <input
                      id="pt-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  {/* Opțiune anonim + nume */}
                  <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                    <div>
                      <label
                        htmlFor="pt-name"
                        className="block text-[13.5px] font-semibold text-[#101D35]"
                      >
                        {type === 'prayer'
                          ? 'Nume sau prenume (opțional)'
                          : 'Nume afișat la mărturie (opțional)'}
                      </label>
                      <input
                        id="pt-name"
                        type="text"
                        maxLength={80}
                        disabled={anonymous}
                        value={anonymous ? 'Anonim' : displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={
                          type === 'prayer' ? 'Ex.: Maria' : 'Ex.: Daniel M., Arad'
                        }
                        className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] placeholder:text-[#8A909B] focus:border-[#101D35] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F2F0EA] disabled:text-[#7A808B]"
                      />
                    </div>

                    <label className="flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3.5 py-2.5 text-[14px] text-[#101D35] transition-colors hover:border-[#C8A96B]">
                      <input
                        type="checkbox"
                        checked={anonymous}
                        onChange={(e) => setAnonymous(e.target.checked)}
                        className="h-4 w-4 accent-[#101D35]"
                      />
                      <span>Trimite anonim (fără nume)</span>
                    </label>
                  </div>

                  {/* Titlu scurt opțional */}
                  <div>
                    <label
                      htmlFor="pt-title"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      {type === 'prayer'
                        ? 'Subiectul rugăciunii (opțional)'
                        : 'Titlul mărturiei (opțional)'}
                    </label>
                    <input
                      id="pt-title"
                      type="text"
                      maxLength={140}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        type === 'prayer'
                          ? 'Ex.: Rugăciune pentru sănătate și pace în familie'
                          : 'Ex.: Dumnezeu mi-a răspuns într-un moment greu'
                      }
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] placeholder:text-[#8A909B] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Mesajul principal */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="pt-message"
                        className="block text-[13.5px] font-semibold text-[#101D35]"
                      >
                        {type === 'prayer'
                          ? 'Cererea ta de rugăciune *'
                          : 'Mărturia ta *'}
                      </label>
                      <span className="text-[12px] tabular-nums text-[#707683]">
                        {message.length} / {MAX_MESSAGE_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="pt-message"
                      required
                      rows={6}
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        type === 'prayer'
                          ? 'Scrie aici motivul tău de rugăciune. Ne vom ruga cu credință pentru tine și familia ta...'
                          : 'Povestește pe scurt cum a lucrat Dumnezeu în viața ta, pentru a-i încuraja și pe alții...'
                      }
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-3 text-[15px] leading-relaxed text-[#101D35] placeholder:text-[#8A909B] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1.5 text-[12.5px] text-[#5B6270]">
                      Te rugăm să nu incluzi date sensibile ale altor persoane (CNP, adrese complete,
                      numere de telefon ale terților).
                    </p>
                  </div>

                  {/* Date de contact opționale, strict private */}
                  <div className="rounded-lg border border-[#E6E3DC] bg-[#FAFAF8] p-4">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#101D35]">
                      <Lock className="h-3.5 w-3.5 text-[#8E6F35]" />
                      <span>Date de contact (opțional · strict private)</span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#5B6270]">
                      Completează doar dacă dorești să poți fi contactat de echipa noastră. Aceste
                      date nu sunt publicate niciodată pe site.
                    </p>
                    <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pt-email"
                          className="block text-[12.5px] font-medium text-[#101D35]"
                        >
                          Adresă de email
                        </label>
                        <input
                          id="pt-email"
                          type="email"
                          maxLength={120}
                          autoComplete="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="nume@exemplu.ro"
                          className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-[14.5px] text-[#101D35] placeholder:text-[#9AA0AA] focus:border-[#101D35] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pt-phone"
                          className="block text-[12.5px] font-medium text-[#101D35]"
                        >
                          Telefon
                        </label>
                        <input
                          id="pt-phone"
                          type="tel"
                          maxLength={32}
                          autoComplete="tel"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="07xx xxx xxx"
                          className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-[14.5px] text-[#101D35] placeholder:text-[#9AA0AA] focus:border-[#101D35] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Acord GDPR obligatoriu */}
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#E6E3DC] bg-white p-4 text-[13.5px] leading-relaxed text-[#2C323B]">
                    <input
                      type="checkbox"
                      required
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#101D35]"
                    />
                    <span>
                      {type === 'prayer' ? (
                        <>
                          Sunt de acord ca {ORGANIZATION.legalName} să prelucreze confidențial
                          această cerere de rugăciune, exclusiv pentru slujirea de rugăciune,
                          conform{' '}
                          <Link
                            to="/politica-de-confidentialitate"
                            className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                          >
                            Politicii de confidențialitate
                          </Link>
                          .
                        </>
                      ) : (
                        <>
                          Sunt de acord ca {ORGANIZATION.legalName} să verifice această mărturie și,
                          numai după aprobare administrativă, să publice textul (fără email sau
                          telefon), conform{' '}
                          <Link
                            to="/politica-de-confidentialitate"
                            className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                          >
                            Politicii de confidențialitate
                          </Link>
                          .
                        </>
                      )}
                    </span>
                  </label>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-[13.5px] text-red-900"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-premium inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-7 text-[15px] font-semibold text-white hover:bg-[#B85F31] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      <span>
                        {submitting
                          ? 'Se trimite...'
                          : type === 'prayer'
                            ? 'Trimite cererea privat'
                            : 'Trimite mărturia spre aprobare'}
                      </span>
                    </button>

                    <span className="text-[12.5px] text-[#5B6270]">
                      Poți solicita oricând ștergerea datelor la{' '}
                      <a
                        href={`mailto:${ORGANIZATION.email}`}
                        className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                      >
                        {ORGANIZATION.email}
                      </a>
                      .
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Coloana dreaptă: Încurajare biblică + Mărturii aprobate */}
          <aside className="space-y-7 lg:col-span-5">
            {/* Verset de încurajare */}
            <div className="rounded-xl bg-[#101D35] p-6 text-white sm:p-7">
              <p className="text-[11.5px] font-semibold tracking-[0.1em] text-[#C8A96B] uppercase">
                Cuvânt de încurajare
              </p>
              <blockquote className="mt-3 font-serif text-[19px] leading-relaxed text-white/95">
                „Nu vă îngrijorați de nimic; ci, în orice lucru, aduceți cererile voastre la
                cunoștința lui Dumnezeu, prin rugăciuni și cereri, cu mulțumiri.”
              </blockquote>
              <p className="mt-3 text-[13px] font-medium text-[#C8A96B]">Filipeni 4:6</p>
            </div>

            {/* Listă mărturii aprobate administrativ */}
            <div className="rounded-xl border border-[#E6E3DC] bg-white p-6 sm:p-7">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#E6E3DC] pb-4">
                <div>
                  <p className="text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                    Mărturii din comunitate
                  </p>
                  <h2 className="mt-1 font-serif text-[23px] font-medium text-[#101D35]">
                    Mărturii aprobate
                  </h2>
                </div>
                {testimonies.length > 0 && (
                  <span className="rounded-md bg-[#F2F0EA] px-2.5 py-1 text-[12px] font-semibold text-[#8E6F35]">
                    {testimonies.length}{' '}
                    {testimonies.length === 1 ? 'mărturie' : 'mărturii'}
                  </span>
                )}
              </div>

              {loadingTestimonies ? (
                <div className="mt-5 space-y-4">
                  <div className="h-28 animate-pulse rounded-lg bg-[#F5F3EE]" />
                  <div className="h-28 animate-pulse rounded-lg bg-[#F5F3EE]" />
                </div>
              ) : testimonies.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed border-[#D8D3C8] bg-[#FAFAF8] p-6 text-center">
                  <Quote className="mx-auto h-6 w-6 text-[#C8A96B]" />
                  <h3 className="mt-3 font-serif text-[18px] font-medium text-[#101D35]">
                    Încă nu sunt mărturii publicate
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#5B6270]">
                    Mărturiile trimise apar aici numai după verificarea și aprobarea echipei
                    Lumina Vie TV. Fii primul care împărtășește cum a lucrat Dumnezeu în viața ta.
                  </p>
                  <button
                    type="button"
                    onClick={switchToTestimonyForm}
                    className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#101D35] bg-white px-4 text-[13.5px] font-semibold text-[#101D35] transition-colors hover:bg-[#101D35] hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Scrie o mărturie</span>
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {testimonies.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-[#E6E3DC] bg-[#FAFAF8] p-5 transition-colors hover:border-[#D5CCB8]"
                    >
                      <div className="flex items-start gap-2.5">
                        <Quote className="mt-1 h-4 w-4 shrink-0 text-[#C8A96B]" />
                        <div className="min-w-0 flex-1">
                          {item.title && (
                            <h3 className="font-serif text-[18px] font-medium leading-snug text-[#101D35]">
                              {item.title}
                            </h3>
                          )}
                          <p
                            className={`${
                              item.title ? 'mt-2' : ''
                            } whitespace-pre-line text-[14.5px] leading-relaxed text-[#2C323B]`}
                          >
                            {item.message}
                          </p>
                          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E3DC]/80 pt-3 text-[12.5px] text-[#5B6270]">
                            <span className="font-semibold text-[#101D35]">
                              — {item.displayName || 'Anonim'}
                            </span>
                            {item.publishedAt && (
                              <span>{formatRomanianDate(item.publishedAt)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
