import { useState } from 'react';
import { Check, Copy, Landmark } from 'lucide-react';
import { BANK_ACCOUNTS, formatAllBankDetailsText, ORGANIZATION } from '../data/siteData';
import { copyToClipboard } from '../lib/clipboard';

export function BankTransferSection() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    setCopyError(null);
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2400);
    } else {
      setCopyError(
        'Nu am putut copia automat. Te rugăm să selectezi manual datele și să le copiezi.'
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Informații generale titular */}
      <div className="flex flex-col justify-between gap-6 rounded-lg border border-[#E6E3DC] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-10">
          <div>
            <p className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
              Titular
            </p>
            <p className="mt-1 text-[16px] font-semibold text-[#101D35]">
              {ORGANIZATION.legalName}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
              CUI
            </p>
            <p className="mt-1 font-mono text-[16px] font-medium text-[#101D35] tabular-nums">
              {ORGANIZATION.cui}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
              Banca
            </p>
            <p className="mt-1 text-[16px] font-semibold text-[#101D35]">
              {ORGANIZATION.bankName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(formatAllBankDetailsText(), 'ALL')}
          className="btn-premium inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-md border border-[#101D35] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#101D35] hover:bg-[#101D35] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap"
        >
          {copiedKey === 'ALL' ? (
            <>
              <Check className="icon-pop h-4 w-4 text-[#C8A96B]" />
              <span>Date copiate</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copiază toate datele bancare</span>
            </>
          )}
        </button>
      </div>

      {/* Cele 4 carduri bancare */}
      <div className="grid gap-5 md:grid-cols-2">
        {BANK_ACCOUNTS.map((account) => {
          const isCopied = copiedKey === account.currency;
          return (
            <div
              key={account.currency}
              className="group flex flex-col justify-between rounded-lg border border-[#E6E3DC] bg-white p-6 transition-[border-color,box-shadow,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C8A96B]/75 hover:shadow-[0_12px_32px_-18px_rgba(16,29,53,0.16)] sm:p-7"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-[19px] font-semibold text-[#101D35]">
                      {account.currencyName}
                    </h3>
                    <p className="mt-1 text-[14px] text-[#5B6270]">{account.bank}</p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#F2F0EA] text-[#101D35] transition-colors duration-300 group-hover:bg-[#101D35] group-hover:text-[#C8A96B]">
                    <Landmark className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-5 rounded-md border border-[#E6E3DC]/80 bg-[#FAFAF8] px-4 py-3.5 transition-colors duration-300 group-hover:border-[#C8A96B]/40">
                  <p className="text-[11px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    IBAN ({account.currency})
                  </p>
                  <p className="mt-1 break-all font-mono text-[14px] font-medium tracking-[0.03em] text-[#101D35] tabular-nums sm:text-[16px]">
                    {account.iban}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => handleCopy(account.iban, account.currency)}
                  className={`btn-premium inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md px-5 py-2.5 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] ${
                    isCopied
                      ? 'bg-[#101D35] text-white'
                      : 'border border-[#E6E3DC] bg-[#FAFAF8] text-[#101D35] hover:border-[#101D35] hover:bg-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="icon-pop h-4 w-4 text-[#C8A96B]" />
                      <span>IBAN {account.currency} copiat</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copiază IBAN</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notă obligatorie detalii plată */}
      <div className="rounded-lg border border-[#C8A96B]/45 bg-[#F2F0EA]/65 px-6 py-5 sm:px-7">
        <p className="text-[15px] font-medium text-[#101D35]">
          La detaliile plății scrie:{' '}
          <span className="font-semibold underline decoration-[#C8A96B] underline-offset-4">
            Donație Lumina Vie TV.
          </span>
        </p>
      </div>

      {copyError && (
        <p role="alert" className="text-[14px] text-[#9A3412]">
          {copyError}
        </p>
      )}
    </div>
  );
}
