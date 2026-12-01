import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Loader2, LogIn, Stamp } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { useSignIn } from './SignInProvider';

/** Shown on member pages to signed-out visitors; opens the sign-in dialog once. */
function SignInGate() {
  const { t } = useI18n();
  const { openSignIn, authReady } = useSignIn();
  const opened = useRef(false);

  useEffect(() => {
    if (authReady && !opened.current) {
      opened.current = true;
      openSignIn();
    }
  }, [authReady, openSignIn]);

  return (
    <div className="flex min-h-[100vh] items-center justify-center bg-holo-wash px-[16px] pt-[60px]">
      {!authReady ? (
        <Loader2 className="size-[28px] animate-spin text-brand" />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex max-w-[420px] flex-col items-center text-center"
        >
          <span className="inline-flex size-[72px] rotate-[-8deg] items-center justify-center rounded-[22px] bg-holo text-white shadow-glow">
            <Stamp className="size-[34px]" />
          </span>
          <h1 className="m-0 mt-[22px] font-display text-[28px] font-bold tracking-[-0.02em] text-foreground">{t('auth.gateTitle')}</h1>
          <p className="m-0 mt-[8px] text-[15px] leading-[1.7] text-muted-foreground">{t('auth.gateBody')}</p>
          <div className="mt-[22px] flex gap-[10px]">
            <Button variant="holo" onClick={() => openSignIn('signIn')}>
              <LogIn />
              {t('auth.tabSignIn')}
            </Button>
            <Button variant="outline" onClick={() => openSignIn('signUp')}>{t('auth.tabSignUp')}</Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default SignInGate;
