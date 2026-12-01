import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Plane, Sparkles, UserRound,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { cn } from '@/lib/utils';
import { useI18n, type MessageKey } from '@/lib/i18n';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import {
  authErrorKey, signInWithEmail, signInWithGoogle, signUpWithEmail,
} from '@/lib/auth';
import type { SignInMode } from './SignInProvider';

// The public demo account from the README.
const DEMO_EMAIL = 'traveler@gmail.com';
const DEMO_PASSWORD = 'travelergogo123';

interface SignInDialogProps {
  open: boolean;
  mode: SignInMode;
  onModeChange: (mode: SignInMode) => void;
  onOpenChange: (open: boolean) => void;
  onSignedIn: () => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Left half: a boarding pass with a plane flying the route. */
function BoardingPass({ passenger }: { passenger: string }) {
  const { t } = useI18n();
  const seat = useMemo(() => `${10 + Math.floor(Math.random() * 30)}${'ACDF'[Math.floor(Math.random() * 4)]}`, []);
  const bars = useMemo(() => Array.from({ length: 42 }, (_, i) => 1 + ((i * 7 + 3) % 4)), []);

  const field = (label: MessageKey, value: string) => (
    <div className="min-w-0">
      <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">{t(label)}</p>
      <p className="m-0 mt-[2px] truncate font-display text-[15px] font-bold">{value}</p>
    </div>
  );

  return (
    <div className="relative flex flex-col overflow-hidden bg-holo p-[28px] text-left text-white max-tablet:p-[20px] max-tablet:pr-[56px]">
      {/* Dot grid + glow */}
      <span className="pointer-events-none absolute inset-[0] opacity-40 [background-image:radial-gradient(rgba(255,255,255,0.35)_1px,transparent_1px)] [background-size:16px_16px]" />
      <span className="pointer-events-none absolute -right-[80px] -top-[80px] size-[240px] rounded-full bg-white/20 blur-[60px]" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-[8px] font-display text-[17px] font-bold">
          <span className="inline-flex size-[28px] items-center justify-center rounded-[9px] bg-white/20">
            <Plane className="size-[15px] -rotate-45" />
          </span>
          Bon Voyage
        </span>
        <span className="rounded-full border border-solid border-white/40 px-[10px] py-[3px] text-[10px] font-bold tracking-[0.2em] max-tablet:hidden">
          BOARDING PASS
        </span>
      </div>

      {/* Route */}
      <div className="relative mt-[26px] max-tablet:mt-[14px]">
        <div className="flex items-end justify-between">
          <div>
            <p className="m-0 font-display text-[38px] font-bold leading-none max-tablet:text-[28px]">TPE</p>
            <p className="m-0 mt-[4px] text-[12px] text-white/75">{t('auth.fromCity')}</p>
          </div>
          <div className="text-right">
            <p className="m-0 font-display text-[38px] font-bold leading-none max-tablet:text-[28px]">ANY</p>
            <p className="m-0 mt-[4px] text-[12px] text-white/75">{t('auth.anywhere')}</p>
          </div>
        </div>
        <svg viewBox="0 0 300 70" className="mt-[-6px] h-[70px] w-full overflow-visible max-tablet:h-[48px]" aria-hidden="true">
          <path id="bv-route" d="M14 62 Q150 -24 286 62" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx="14" cy="62" r="5" fill="white" />
          <circle cx="286" cy="62" r="5" fill="none" stroke="white" strokeWidth="2">
            <animate attributeName="r" values="4;9;4" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0.2;1" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <g>
            <path d="M-9 -2 L4 -2 L10 -7 L13 -7 L9 -2 L13 -2 L15 -5 L17 -5 L16 0 L17 5 L15 5 L13 2 L9 2 L13 7 L10 7 L4 2 L-9 2 Q-12 0 -9 -2 Z" fill="white" />
            <animateMotion dur="4.5s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.55 1">
              <mpath href="#bv-route" />
            </animateMotion>
          </g>
        </svg>
      </div>

      <div className="relative mt-[18px] grid grid-cols-2 gap-x-[16px] gap-y-[14px] max-tablet:hidden">
        {field('auth.passenger', passenger)}
        {field('auth.class', t('auth.classValue'))}
        {field('auth.gate', 'B7')}
        {field('auth.seat', seat)}
      </div>

      <div className="relative mt-auto pt-[24px] max-tablet:hidden">
        <p className="m-0 mb-[14px] text-[14px] leading-[1.6] text-white/90">{t('auth.tagline')}</p>
        <div className="flex h-[38px] items-stretch gap-[2px] opacity-85" aria-hidden="true">
          {bars.map((w, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={i} className="bg-white" style={{ width: w, opacity: i % 5 === 0 ? 0.5 : 1 }} />
          ))}
        </div>
      </div>

      {/* Perforation between the stub and the form */}
      <span className="pointer-events-none absolute -right-[12px] -top-[12px] size-[24px] rounded-full bg-card max-tablet:hidden" />
      <span className="pointer-events-none absolute -bottom-[12px] -right-[12px] size-[24px] rounded-full bg-card max-tablet:hidden" />
      <span className="pointer-events-none absolute bottom-[18px] right-[0] top-[18px] border-0 border-r-2 border-dashed border-white/45 max-tablet:hidden" />
    </div>
  );
}

const inputWrap = 'relative flex items-center';
const inputIcon = 'pointer-events-none absolute left-[14px] size-[17px] text-muted-foreground';
const inputClass = `h-[48px] w-full rounded-[14px] border border-solid border-input bg-background pl-[42px] pr-[14px]
  text-[15px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground
  focus:border-primary focus:shadow-glow`;

/** Sign-in / sign-up dialog with Google and email, styled as a boarding pass. */
function SignInDialog({
  open, mode, onModeChange, onOpenChange, onSignedIn,
}: SignInDialogProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<MessageKey>();

  useEffect(() => {
    if (open) {
      setError(undefined);
      setBusy(null);
    } else {
      setPassword('');
      setShowPassword(false);
    }
  }, [open]);
  useEffect(() => { setError(undefined); }, [mode]);

  const signUp = mode === 'signUp';

  function fillDemo() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(undefined);
  }
  const passenger = (name.trim() || email.split('@')[0] || 'YOU').toUpperCase();

  function done(displayName: string | null | undefined) {
    onSignedIn();
    onOpenChange(false);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: t('auth.welcome', { name: displayName || t('account.traveler') }),
      showConfirmButton: false,
      timer: 2400,
    });
  }

  async function google() {
    setError(undefined);
    setBusy('google');
    try {
      const user = await signInWithGoogle();
      done(user.displayName);
    } catch (e) {
      setError(authErrorKey(e));
    } finally {
      setBusy(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password || (signUp && !name.trim())) {
      setError('auth.error.missing');
      return;
    }
    setError(undefined);
    setBusy('email');
    try {
      const user = signUp
        ? await signUpWithEmail(name.trim(), email, password)
        : await signInWithEmail(email, password);
      done(user.displayName ?? name);
    } catch (err) {
      setError(authErrorKey(err) ?? 'auth.error.generic');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid w-[880px] grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] overflow-hidden p-0 max-tablet:grid-cols-1">
        <BoardingPass passenger={passenger} />

        <div className="flex flex-col p-[32px] max-tablet:p-[20px]">
          {/* Mode switch */}
          <div className="relative grid w-fit grid-cols-2 rounded-full bg-muted p-[4px]">
            {(['signIn', 'signUp'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onModeChange(m)}
                aria-pressed={mode === m}
                className={cn(
                  'relative z-[1] h-[34px] rounded-full border-0 bg-transparent px-[18px] text-[14px] font-semibold cursor-pointer transition-colors',
                  mode === m ? 'text-white' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode === m && (
                  <motion.span layoutId="auth-tab" className="absolute inset-[0] -z-[1] rounded-full bg-holo shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                {t(m === 'signIn' ? 'auth.tabSignIn' : 'auth.tabSignUp')}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-[22px]"
            >
              <DialogTitle className="text-[26px] tracking-[-0.02em]">
                {t(signUp ? 'auth.signUpTitle' : 'auth.signInTitle')}
              </DialogTitle>
              <DialogDescription>{t(signUp ? 'auth.signUpSubtitle' : 'auth.signInSubtitle')}</DialogDescription>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={() => google()}
            disabled={busy !== null}
            className="mt-[22px] inline-flex h-[48px] items-center justify-center gap-[10px] rounded-[14px] border border-solid border-border bg-background text-[15px] font-semibold text-foreground cursor-pointer transition-all hover:-translate-y-[1px] hover:shadow-card disabled:cursor-wait disabled:opacity-70"
          >
            {busy === 'google' ? <Loader2 className="size-[18px] animate-spin" /> : <GoogleMark />}
            {t('auth.google')}
          </button>

          <div className="my-[18px] flex items-center gap-[12px] text-[12px] text-muted-foreground">
            <span className="h-[1px] flex-1 bg-border" />
            {t('auth.or')}
            <span className="h-[1px] flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="flex flex-col gap-[12px]" noValidate>
            <AnimatePresence initial={false}>
              {signUp && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <label className={inputWrap} htmlFor="auth-name">
                    <UserRound className={inputIcon} />
                    <input id="auth-name" className={inputClass} autoComplete="nickname" placeholder={t('signIn.name')} value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                </motion.div>
              )}
            </AnimatePresence>
            <label className={inputWrap} htmlFor="auth-email">
              <Mail className={inputIcon} />
              <input id="auth-email" type="email" className={inputClass} autoComplete="email" placeholder={t('signIn.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className={inputWrap} htmlFor="auth-password">
              <Lock className={inputIcon} />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className={cn(inputClass, 'pr-[46px]')}
                autoComplete={signUp ? 'new-password' : 'current-password'}
                placeholder={signUp ? `${t('signIn.password')} · ${t('auth.passwordHint')}` : t('signIn.password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                className="absolute right-[8px] inline-flex size-[34px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-[17px]" /> : <Eye className="size-[17px]" />}
              </button>
            </label>

            <AnimatePresence>
              {error && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: [0, -5, 5, -3, 0] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="m-0 rounded-[12px] bg-[#e5484d]/10 px-[12px] py-[9px] text-[13px] font-medium text-[#e5484d]"
                >
                  {t(error)}
                </motion.p>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={busy !== null}
              className="group mt-[4px] inline-flex h-[50px] items-center justify-center gap-[8px] rounded-[14px] border-0 bg-holo text-[15px] font-bold text-white cursor-pointer transition-all hover:shadow-glow disabled:cursor-wait disabled:opacity-75"
            >
              {busy === 'email' ? <Loader2 className="size-[18px] animate-spin" /> : null}
              {t(signUp ? 'signUp.submit' : 'signIn.submit')}
              {busy !== 'email' && <ArrowRight className="size-[17px] transition-transform group-hover:translate-x-[3px]" />}
            </button>
          </form>

          {!signUp && (
            <button
              type="button"
              onClick={() => fillDemo()}
              className="mt-[14px] inline-flex items-center justify-center gap-[6px] self-center rounded-full border border-dashed border-border bg-transparent px-[14px] py-[7px] text-[13px] font-semibold text-brand cursor-pointer hover:bg-muted"
            >
              <Sparkles className="size-[14px]" />
              {t('auth.demo')}
            </button>
          )}

          <p className="m-0 mt-auto pt-[18px] text-center text-[13px] text-muted-foreground">
            <button
              type="button"
              onClick={() => onModeChange(signUp ? 'signIn' : 'signUp')}
              className="border-0 bg-transparent p-0 text-[13px] font-semibold text-brand cursor-pointer hover:underline"
            >
              {t(signUp ? 'signUp.toSignIn' : 'signIn.toSignUp')}
            </button>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default SignInDialog;
