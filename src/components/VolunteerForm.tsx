import { useEffect, useState } from 'react';
import { CheckCircle2, Info, Mail, MessageCircle, Send } from 'lucide-react';
import { ORGANIZATION, VOLUNTEER_AREAS } from '../data/siteData';
import { FormSubmitResult, submitVolunteerForm } from '../services/formsService';

interface VolunteerFormProps {
  preselectedArea?: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  area?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function VolunteerForm({ preselectedArea }: VolunteerFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(preselectedArea || VOLUNTEER_AREAS[0].label);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FormSubmitResult | null>(null);

  useEffect(() => {
    if (preselectedArea) {
      setArea(preselectedArea);
    }
  }, [preselectedArea]);

  const validate = (): FieldErrors => {
    const nextErrors: FieldErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Te rugăm să introduci numele complet (minim 2 caractere).';
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Te rugăm să introduci o adresă de email validă.';
    }
    const digitsOnly = phone.replace(/[^\d]/g, '');
    if (digitsOnly.length < 9) {
      nextErrors.phone = 'Te rugăm să introduci un număr de telefon valid (minim 9 cifre).';
    }
    if (!area.trim()) {
      nextErrors.area = 'Te rugăm să alegi domeniul în care dorești să ajuți.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Te rugăm să scrii câteva detalii despre cum dorești să te implici (minim 10 caractere).';
    }

    return nextErrors;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setResult(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    const response = await submitVolunteerForm({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      area,
      message: message.trim(),
    });
    setSubmitting(false);
    setResult(response);

    if (response.status === 'sent') {
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setErrors({});
    }
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-9"
      noValidate
    >
      <h3 className="text-[22px] font-semibold text-[#101D35]">
        Formular de voluntariat
      </h3>
      <p className="mt-2 text-[15px] text-[#5B6270]">
        Completează datele tale și domeniul în care dorești să te implici.
      </p>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        {/* Nume */}
        <div>
          <label htmlFor="vol-name" className="block text-[13px] font-semibold text-[#101D35]">
            Nume *
          </label>
          <input
            id="vol-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError('name');
            }}
            placeholder="Nume și prenume"
            className={`mt-2 min-h-[48px] w-full rounded-md border bg-[#FAFAF8] px-4 text-[15px] text-[#101D35] placeholder:text-[#5B6270]/65 focus:bg-white focus:outline-none ${
              errors.name
                ? 'border-[#9A3412] focus:border-[#9A3412]'
                : 'border-[#E6E3DC] focus:border-[#101D35]'
            }`}
          />
          {errors.name && (
            <p role="alert" className="mt-1.5 text-[13px] text-[#9A3412]">
              {errors.name}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="vol-email" className="block text-[13px] font-semibold text-[#101D35]">
            Email *
          </label>
          <input
            id="vol-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            placeholder="exemplu@email.ro"
            className={`mt-2 min-h-[48px] w-full rounded-md border bg-[#FAFAF8] px-4 text-[15px] text-[#101D35] placeholder:text-[#5B6270]/65 focus:bg-white focus:outline-none ${
              errors.email
                ? 'border-[#9A3412] focus:border-[#9A3412]'
                : 'border-[#E6E3DC] focus:border-[#101D35]'
            }`}
          />
          {errors.email && (
            <p role="alert" className="mt-1.5 text-[13px] text-[#9A3412]">
              {errors.email}
            </p>
          )}
        </div>

        {/* Telefon */}
        <div>
          <label htmlFor="vol-phone" className="block text-[13px] font-semibold text-[#101D35]">
            Telefon *
          </label>
          <input
            id="vol-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError('phone');
            }}
            placeholder="07xx xxx xxx"
            className={`mt-2 min-h-[48px] w-full rounded-md border bg-[#FAFAF8] px-4 text-[15px] text-[#101D35] tabular-nums placeholder:text-[#5B6270]/65 focus:bg-white focus:outline-none ${
              errors.phone
                ? 'border-[#9A3412] focus:border-[#9A3412]'
                : 'border-[#E6E3DC] focus:border-[#101D35]'
            }`}
          />
          {errors.phone && (
            <p role="alert" className="mt-1.5 text-[13px] text-[#9A3412]">
              {errors.phone}
            </p>
          )}
        </div>

        {/* Domeniu */}
        <div>
          <label htmlFor="vol-area" className="block text-[13px] font-semibold text-[#101D35]">
            Domeniul în care dorești să ajuți *
          </label>
          <select
            id="vol-area"
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              clearFieldError('area');
            }}
            className={`mt-2 min-h-[48px] w-full rounded-md border bg-[#FAFAF8] px-4 text-[15px] text-[#101D35] focus:bg-white focus:outline-none ${
              errors.area
                ? 'border-[#9A3412] focus:border-[#9A3412]'
                : 'border-[#E6E3DC] focus:border-[#101D35]'
            }`}
          >
            {VOLUNTEER_AREAS.map((item) => (
              <option key={item.id} value={item.label}>
                {item.label}
              </option>
            ))}
          </select>
          {errors.area && (
            <p role="alert" className="mt-1.5 text-[13px] text-[#9A3412]">
              {errors.area}
            </p>
          )}
        </div>
      </div>

      {/* Mesaj */}
      <div className="mt-5">
        <label htmlFor="vol-message" className="block text-[13px] font-semibold text-[#101D35]">
          Mesaj *
        </label>
        <textarea
          id="vol-message"
          rows={4}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            clearFieldError('message');
          }}
          placeholder="Scrie pe scurt despre experiența, disponibilitatea sau dorința ta de a ajuta..."
          className={`mt-2 w-full rounded-md border bg-[#FAFAF8] px-4 py-3 text-[15px] leading-relaxed text-[#101D35] placeholder:text-[#5B6270]/65 focus:bg-white focus:outline-none ${
            errors.message
              ? 'border-[#9A3412] focus:border-[#9A3412]'
              : 'border-[#E6E3DC] focus:border-[#101D35]'
          }`}
        />
        {errors.message && (
          <p role="alert" className="mt-1.5 text-[13px] text-[#9A3412]">
            {errors.message}
          </p>
        )}
      </div>

      {/* Rezultat */}
      {result && (
        <div
          role={result.status === 'error' ? 'alert' : 'status'}
          className={`mt-6 rounded-md border px-5 py-4 text-[14px] leading-relaxed ${
            result.status === 'sent'
              ? 'border-[#14532D]/25 bg-[#14532D]/5 text-[#14532D]'
              : result.status === 'error'
                ? 'border-[#9A3412]/30 bg-[#9A3412]/6 text-[#9A3412]'
                : 'border-[#C8A96B]/55 bg-[#F2F0EA]/80 text-[#101D35]'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.status === 'sent' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
            )}
            <div className="space-y-3">
              <p>{result.message}</p>
              {result.mailtoFallbackUrl && result.status !== 'sent' && (
                <div className="flex flex-wrap gap-3">
                  <a
                    href={result.mailtoFallbackUrl}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#101D35] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Trimite prin Email</span>
                  </a>
                  <a
                    href={ORGANIZATION.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#101D35]/25 bg-white px-4 text-[13px] font-semibold text-[#101D35] transition-colors hover:border-[#101D35]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Scrie pe WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-7">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#101D35] px-7 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#1A2D4E] disabled:opacity-60 sm:w-auto"
        >
          <Send className="h-4 w-4 text-[#C8A96B]" />
          <span>{submitting ? 'Se validează...' : 'Trimite înscrierea'}</span>
        </button>
      </div>
    </form>
  );
}
