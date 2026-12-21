'use client';

import React, { useContext, useEffect, useState } from 'react';
import { toast } from '@/components/ui/sonner';
import { signOut } from 'firebase/auth';
import {
  BookOpen, CalendarRange, Compass, Download, Glasses, Heart, Languages, LogIn, LogOut, Menu,
  NotebookPen,
  Plane, Stamp, UserRound, X,
} from 'lucide-react';
import { useNavigate, Link, useLocation } from '@/lib/router';
import { cn } from '@/lib/utils';
import { LOCALES, useI18n, type MessageKey } from '@/lib/i18n';
import { MESSAGES } from '@/lib/i18n/messages';
import ThemeToggle from '@/components/ui/theme-toggle';
import SiteSearch from '@/components/Search/SiteSearch';
import Avatar from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import UserContext from '../UserContextComponent';
import { useUserProfile } from '../../lib/account-data';
import { useSignIn } from '../Auth/SignInProvider';
import useInstallPrompt from '../../lib/pwa';
import { auth } from '../../utils/firebase-init';

const NAV_ITEMS: { label: MessageKey; to: string; path: string; icon: typeof Compass }[] = [
  {
    label: 'nav.planner', to: '/my-schedules', path: '/my-schedules', icon: CalendarRange,
  },
  {
    label: 'nav.guides', to: '/guides', path: '/guides', icon: Compass,
  },
  {
    label: 'nav.articles', to: '/all-articles', path: '/all-articles', icon: BookOpen,
  },
  {
    label: 'nav.vr', to: '/vr-page', path: '/vr-page', icon: Glasses,
  },
];

const ACCOUNT_ITEMS: { label: MessageKey; to: string; icon: typeof Compass }[] = [
  { label: 'nav.passport', to: '/passport', icon: Stamp },
  { label: 'nav.mySchedules', to: '/my-schedules', icon: CalendarRange },
  { label: 'nav.myArticles', to: '/my-articles', icon: NotebookPen },
  { label: 'nav.myFavorites', to: '/my-favorites', icon: Heart },
  { label: 'nav.profile', to: '/profile', icon: UserRound },
];

const iconButton = `inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border
  border-solid border-border bg-glass text-foreground cursor-pointer backdrop-blur-md transition-all
  hover:shadow-glow outline-none focus-visible:ring-2 focus-visible:ring-ring`;

/** Globe button that switches the interface language. */
export function LanguageMenu({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={t('nav.language')} title={t('nav.language')} className={cn(iconButton, className)}>
        <Languages className="size-[17px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuLabel>{t('nav.language')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(value) => setLocale(value as typeof locale)}
        >
          {LOCALES.map((code) => (
            <DropdownMenuRadioItem key={code} value={code}>
              {MESSAGES[code]['lang.name']}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SiteHeader() {
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { openSignIn } = useSignIn();
  const { canInstall, install } = useInstallPrompt();

  // Close the drawer whenever the route changes.
  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  function signOutFunction() {
    signOut(auth).then(() => navigate({ pathname: '/' })).catch((error) => {
      toast.error(t('common.error'), { description: String(error) });
    });
  }

  // Same photo and name as the profile page, not the sign-in provider's.
  const profile = useUserProfile();
  const avatar = profile?.photo_url || user.photoURL;
  const avatarName = profile?.name || user.displayName || user.email;

  return (
    <>
      <header
        className={`fixed inset-x-[0] top-[0] z-[2000] h-[60px] flex items-center justify-between gap-[12px]
          px-[24px] bg-glass text-foreground backdrop-blur-xl border-b border-solid border-border
          border-x-0 border-t-0 max-tablet:px-[16px]`}
      >
        <Link to="/" className="flex items-center gap-[8px] [text-decoration:none] text-foreground">
          <span className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-[10px] bg-holo text-white shadow-glow">
            <Plane className="size-[17px] -rotate-45" />
          </span>
          <span className="font-display text-[21px] font-bold tracking-[-0.01em] whitespace-nowrap max-mobile-lg:hidden">Bon Voyage</span>
        </Link>

        <nav className="ml-auto flex items-center gap-[2px] max-tablet:hidden">
          {NAV_ITEMS.map(({ label, to, path }) => {
            // The guides list and the single guide pages (/guides/<post>) share one tab.
            const active = pathname === path || (path === '/guides' && pathname.startsWith('/guides/'));
            return (
              <Link
                key={path}
                to={to}
                className={cn(
                  `relative px-[12px] py-[8px] rounded-[10px] text-[14px] font-semibold whitespace-nowrap
                  [text-decoration:none] transition-colors hover:bg-muted`,
                  active ? 'text-brand' : 'text-foreground',
                )}
              >
                {t(label)}
                {active && <span className="absolute inset-x-[12px] -bottom-[2px] h-[3px] rounded-full bg-holo" />}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-[8px] max-tablet:ml-auto">
          <SiteSearch />
          <LanguageMenu className="max-tablet:hidden" />
          <ThemeToggle />
          {user.uid ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t('nav.accountMenu')}
                className="max-tablet:hidden h-[38px] w-[38px] rounded-full border-0 p-[2px] bg-holo cursor-pointer outline-none transition-shadow hover:shadow-glow focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar src={avatar} name={avatarName} decorative className="h-full w-full" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[240px]">
                <div className="flex items-center gap-[10px] px-[10px] py-[8px]">
                  <Avatar src={avatar} name={avatarName} decorative className="h-[40px] w-[40px]" />
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[14px] font-semibold">{avatarName || t('account.traveler')}</p>
                    <p className="m-0 truncate text-[12px] text-muted-foreground">{user.email}</p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                {ACCOUNT_ITEMS.map(({ label, to, icon: Icon }) => (
                  <DropdownMenuItem key={to} onSelect={() => navigate({ pathname: to })}>
                    <Icon className="text-brand" />
                    {t(label)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                {canInstall && (
                  <DropdownMenuItem onSelect={() => install()}>
                    <Download className="text-brand" />
                    {t('pwa.install')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => signOutFunction()}>
                  <LogOut />
                  {t('nav.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <button
              type="button"
              onClick={() => openSignIn()}
              className="max-tablet:hidden inline-flex h-[36px] items-center gap-[6px] rounded-full border-0 bg-holo px-[16px] text-[14px] font-semibold text-white cursor-pointer transition-shadow hover:shadow-glow"
            >
              <LogIn className="size-[15px]" />
              {t('nav.signIn')}
            </button>
          )}
          <button
            type="button"
            aria-label={t('nav.openMenu')}
            onClick={() => setDrawerOpen(true)}
            className="hidden max-tablet:inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border-0 bg-transparent text-foreground cursor-pointer"
          >
            <Menu className="size-[22px]" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-[0] z-[2100] flex justify-end bg-overlay backdrop-blur-sm">
          <button
            type="button"
            aria-label={t('nav.closeMenu')}
            className="flex-1 border-0 bg-transparent cursor-default"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative flex h-full w-[300px] max-w-[85vw] flex-col overflow-y-auto bg-card text-card-foreground shadow-card">
            <div className="relative flex items-center gap-[12px] bg-holo px-[20px] py-[24px] text-white">
              <Avatar src={avatar} name={avatarName} decorative className="h-[46px] w-[46px] ring-2 ring-white/70" />
              <Link to="/profile" className="font-semibold [text-decoration:none] text-white">
                {avatarName || t('nav.guest')}
              </Link>
              <button
                type="button"
                aria-label={t('nav.closeMenu')}
                onClick={() => setDrawerOpen(false)}
                className="absolute right-[12px] top-[12px] inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-0 bg-white/20 text-white cursor-pointer"
              >
                <X className="size-[16px]" />
              </button>
            </div>
            <nav className="flex flex-col py-[8px]">
              {[...NAV_ITEMS, ...ACCOUNT_ITEMS.filter((item) => item.to !== '/my-schedules')].map(({ label, to, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex items-center gap-[14px] px-[22px] h-[50px] text-[15px] font-medium [text-decoration:none] hover:bg-muted"
                >
                  <Icon className="size-[19px] text-brand" />
                  {t(label)}
                </Link>
              ))}
            </nav>
            <div className="mx-[16px] flex items-center justify-between rounded-[14px] bg-muted px-[14px] py-[10px]">
              <span className="flex items-center gap-[8px] text-[14px] font-medium">
                <Languages className="size-[17px] text-brand" />
                {t('nav.language')}
              </span>
              <LanguageMenu />
            </div>
            {canInstall && (
              <button
                type="button"
                onClick={() => install()}
                className="mx-[16px] mt-[10px] inline-flex h-[44px] shrink-0 items-center justify-center gap-[8px] rounded-[12px] border border-solid border-border bg-transparent text-[14px] font-semibold text-foreground cursor-pointer hover:bg-muted"
              >
                <Download className="size-[16px] text-brand" />
                {t('pwa.install')}
              </button>
            )}
            {user.uid ? (
              <button
                type="button"
                onClick={() => signOutFunction()}
                className="mx-[16px] mt-auto mb-[20px] inline-flex h-[44px] shrink-0 items-center justify-center gap-[8px] rounded-[12px] border border-solid border-border bg-transparent text-[14px] font-semibold cursor-pointer hover:bg-muted"
              >
                <LogOut className="size-[16px]" />
                {t('nav.signOut')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setDrawerOpen(false); openSignIn(); }}
                className="mx-[16px] mt-auto mb-[20px] inline-flex h-[44px] shrink-0 items-center justify-center gap-[8px] rounded-[12px] border-0 bg-holo text-[14px] font-semibold text-white cursor-pointer"
              >
                <LogIn className="size-[16px]" />
                {t('nav.signIn')}
              </button>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export default SiteHeader;
