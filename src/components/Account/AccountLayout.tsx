import React, {
  useContext, useEffect, useState, type ReactNode,
} from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  CalendarRange, Heart, NotebookPen, Stamp, UserRound,
} from 'lucide-react';
import { Link, useLocation } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n, type MessageKey } from '@/lib/i18n';
import Avatar from '@/components/ui/avatar';
import SiteHeader from '../Headers/SiteHeader';
import SignInGate from '../Auth/SignInGate';
import UserContext from '../UserContextComponent';
import db from '../../utils/firebase-init';
import type { UserProfile } from '../../types';

const NAV: { to: string; label: MessageKey; icon: typeof Heart }[] = [
  { to: '/passport', label: 'nav.passport', icon: Stamp },
  { to: '/my-schedules', label: 'nav.mySchedules', icon: CalendarRange },
  { to: '/my-articles', label: 'nav.myArticles', icon: NotebookPen },
  { to: '/my-favorites', label: 'nav.myFavorites', icon: Heart },
  { to: '/profile', label: 'nav.profile', icon: UserRound },
];

/** Live profile document of the signed-in user. */
export function useUserProfile(): UserProfile | undefined {
  const user = useContext(UserContext);
  const [profile, setProfile] = useState<UserProfile>();
  useEffect(() => {
    if (!user.uid) return undefined;
    return onSnapshot(doc(db, 'users', user.uid), (snap) => {
      setProfile(snap.data() as UserProfile | undefined);
    });
  }, [user.uid]);
  return profile;
}

function AccountNav() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const user = useContext(UserContext);
  const profile = useUserProfile();
  const photo = profile?.photo_url || user.photoURL;
  const displayName = profile?.name || user.displayName || user.email;

  return (
    <>
      {/* Desktop: sidebar with a passport-style identity card. */}
      <aside className="sticky top-[84px] flex h-fit w-[240px] shrink-0 flex-col gap-[18px] max-laptop:w-[210px] max-tablet:hidden">
        <Link
          to="/passport"
          className="relative overflow-hidden rounded-[20px] border-holo p-[16px] text-left [text-decoration:none] text-foreground shadow-card"
        >
          <div className="pointer-events-none absolute -right-[30px] -top-[30px] h-[100px] w-[100px] rounded-full bg-holo opacity-25 blur-[24px]" />
          <p className="relative m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-holo w-fit">
            Passport
          </p>
          <div className="relative mt-[10px] flex items-center gap-[12px]">
            <Avatar src={photo} name={displayName} decorative className="h-[48px] w-[48px] ring-2 ring-primary/30" />
            <div className="min-w-0">
              <p className="m-0 truncate font-semibold">{profile?.name || user.displayName || t('account.traveler')}</p>
              <p className="m-0 truncate text-[12px] text-muted-foreground">{profile?.email || user.email}</p>
            </div>
          </div>
        </Link>
        <nav className="flex flex-col gap-[4px]">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  `relative flex h-[44px] items-center gap-[12px] rounded-[12px] px-[14px]
                  text-[15px] font-semibold [text-decoration:none] transition-colors`,
                  active ? 'bg-primary/12 text-brand' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {active && <span className="absolute left-[0] top-[10px] bottom-[10px] w-[3px] rounded-full bg-holo" />}
                <Icon className="size-[18px]" />
                {t(label)}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile: horizontal pills under the header. */}
      <nav className="hidden max-tablet:flex gap-[8px] overflow-x-auto pb-[4px] [scrollbar-width:none]">
        {NAV.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                `inline-flex h-[38px] shrink-0 items-center gap-[6px] rounded-full px-[14px] text-[14px]
                font-semibold [text-decoration:none] border border-solid`,
                active ? 'border-transparent bg-holo text-white' : 'border-border bg-card text-foreground',
              )}
            >
              <Icon className="size-[16px]" />
              {t(label)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

interface AccountLayoutProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** Shell for the signed-in member pages: header, account navigation and page heading. */
export default function AccountLayout({
  title, description, actions, children,
}: AccountLayoutProps) {
  const user = useContext(UserContext);
  return (
    <>
      <SiteHeader />
      {user.uid ? (
        <div className="min-h-[100vh] bg-holo-wash">
          <div className="mx-auto flex w-[min(1240px,calc(100%-32px))] gap-[36px] pt-[84px] pb-[60px] max-tablet:flex-col max-tablet:gap-[18px] max-tablet:pt-[76px]">
            <AccountNav />
            <main className="min-w-0 flex-1 text-left">
              <div className="mb-[24px] flex flex-wrap items-end justify-between gap-[16px]">
                <div>
                  <h1 className="m-0 font-display text-[32px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[26px]">
                    {title}
                  </h1>
                  {description && <p className="m-0 mt-[6px] text-[15px] text-muted-foreground">{description}</p>}
                </div>
                {actions}
              </div>
              {children}
            </main>
          </div>
        </div>
      ) : <SignInGate />}
    </>
  );
}
