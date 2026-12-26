import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, LogOut, MessageSquare, ShieldAlert } from 'lucide-react';
import {
  GoogleSessionUser,
  NewsComment,
  postNewsComment,
  signInWithGoogleCredential,
} from '../services/newsApi';

interface GoogleAccountsApi {
  id: {
    initialize(config: {
      client_id: string;
      callback: (response: { credential?: string }) => void;
    }): void;
    renderButton(
      parent: HTMLElement,
      options: Record<string, string | number>
    ): void;
  };
}

declare global {
  interface Window {
    google?: { accounts?: GoogleAccountsApi };
  }
}

interface NewsCommentsSectionProps {
  slug: string;
  initialComments: NewsComment[];
  googleAuthEnabled: boolean;
  googleClientId: string | null;
}

const MAX_COMMENT_LENGTH = 1000;

export function NewsCommentsSection({
  slug,
  initialComments,
  googleAuthEnabled,
  googleClientId,
}: NewsCommentsSectionProps) {
  const [comments, setComments] = useState<NewsComment[]>(initialComments);
  // Păstrăm tokenul Google doar în memorie React (niciodată în localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [user, setUser] = useState<GoogleSessionUser | null>(null);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  useEffect(() => {
    if (!googleAuthEnabled || !googleClientId || user) return;

    let cancelled = false;
    const renderBtn = () => {
      if (cancelled || !googleButtonRef.current || !window.google?.accounts?.id) return;
      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) return;
          setFeedback(null);
          try {
            const auth = await signInWithGoogleCredential(response.credential);
            if (!cancelled) {
              setSessionToken(auth.token);
              setUser(auth.user);
            }
          } catch (err) {
            if (!cancelled) {
              setFeedback({
                type: 'error',
                text: err instanceof Error ? err.message : 'Conectarea cu Google nu a reușit.',
              });
            }
          }
        },
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        locale: 'ro',
      });
    };

    const existing = document.getElementById('google-identity-script');
    if (existing) {
      if (window.google?.accounts?.id) {
        renderBtn();
      } else {
        existing.addEventListener('load', renderBtn);
      }
    } else {
      const script = document.createElement('script');
      script.id = 'google-identity-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', renderBtn);
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [googleAuthEnabled, googleClientId, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!sessionToken || submitting) return;
    const trimmed = text.trim();
    if (trimmed.length < 4) {
      setFeedback({ type: 'warning', text: 'Scrie un comentariu de cel puțin 4 caractere.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await postNewsComment(slug, trimmed, sessionToken);
      if (result.status === 'approved' && result.comment) {
        setComments((prev) => [result.comment!, ...prev]);
        setText('');
        setFeedback({ type: 'success', text: result.message });
      } else {
        setFeedback({ type: 'warning', text: result.message });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Comentariul nu a putut fi trimis momentan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setSessionToken(null);
    setUser(null);
    setFeedback(null);
  };

  return (
    <section aria-labelledby="comments-heading" className="mt-12 border-t border-[#E6E3DC] pt-10">
      <div className="flex items-center gap-2.5">
        <MessageSquare className="h-5 w-5 text-[#8E6F35]" aria-hidden="true" />
        <h2 id="comments-heading" className="font-serif text-[24px] font-medium text-[#101D35]">
          Comentarii ({comments.length})
        </h2>
      </div>
      <p className="mt-2 text-[14px] text-[#5B6270]">
        Oricine poate citi comentariile. Pentru a scrie un comentariu este necesară conectarea cu
        contul Google; toate mesajele sunt verificate automat cu respect față de valorile creștine.
      </p>

      {/* Zona de adăugare comentariu */}
      <div className="mt-6 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:p-6">
        {user ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DC]/80 pb-3">
              <div className="flex items-center gap-2.5">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#101D35] text-[13px] font-semibold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="text-[14px] font-medium text-[#101D35]">{user.name}</div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#5B6270] transition-colors hover:text-[#101D35]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Deconectare</span>
              </button>
            </div>

            <div>
              <label htmlFor="comment-input" className="sr-only">
                Scrie un comentariu
              </label>
              <textarea
                id="comment-input"
                rows={4}
                maxLength={MAX_COMMENT_LENGTH}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Împărtășește un gând respectuos legat de această știre..."
                className="w-full rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[15px] leading-relaxed text-[#2C323B] placeholder:text-[#5B6270]/70 focus:border-[#101D35] focus:bg-white focus:outline-none"
              />
              <div className="mt-1.5 flex items-center justify-between text-[12px] text-[#5B6270]">
                <span>Limbajul ofensator sau vulgar nu este acceptat.</span>
                <span className="tabular-nums">
                  {text.length} / {MAX_COMMENT_LENGTH}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || text.trim().length < 4}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Se verifică mesajul…</span>
                </>
              ) : (
                <span>Trimite comentariul</span>
              )}
            </button>
          </form>
        ) : googleAuthEnabled && googleClientId ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14px] font-medium text-[#101D35]">
              Conectează-te cu contul Google pentru a lăsa un comentariu:
            </p>
            <div ref={googleButtonRef} />
          </div>
        ) : (
          <div className="text-[14px] leading-relaxed text-[#5B6270]">
            Conectarea cu contul Google pentru comentarii va fi activată imediat după configurarea
            identificatorului Google pe server. Până atunci poți citi comentariile deja aprobate.
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-md border px-4 py-3 text-[14px] leading-snug ${
              feedback.type === 'success'
                ? 'border-[#C8A96B]/60 bg-[#FAFAF8] text-[#101D35]'
                : feedback.type === 'warning'
                  ? 'border-[#CC6F3E]/50 bg-[#FFF7ED] text-[#9A3412]'
                  : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" aria-hidden="true" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Lista comentariilor aprobate */}
      <div className="mt-8 space-y-4">
        {comments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E6E3DC] bg-[#FAFAF8] p-6 text-center text-[14px] text-[#5B6270]">
            Nu există încă comentarii aprobate la această știre. Fii primul care împărtășește un gând
            respectuos.
          </p>
        ) : (
          comments.map((comment) => (
            <article
              key={comment.id}
              className="rounded-lg border border-[#E6E3DC] bg-white p-5"
            >
              <div className="flex items-center gap-3">
                {comment.authorPicture ? (
                  <img
                    src={comment.authorPicture}
                    alt={comment.authorName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101D35]/10 text-[13px] font-semibold text-[#101D35]">
                    {comment.authorName.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div>
                  <p className="text-[14px] font-semibold text-[#101D35]">{comment.authorName}</p>
                  <time dateTime={comment.createdAt} className="text-[12px] text-[#5B6270]">
                    {comment.createdAtRo}
                  </time>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-[#2C323B]">
                {comment.text}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
