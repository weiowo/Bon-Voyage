import React, { useContext, useEffect, useState } from 'react';
import { signOut, updateProfile } from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { useTheme } from 'next-themes';
import {
  Camera, Check, Heart, Loader2, LogOut, Monitor, Moon, NotebookPen, Pencil, Plane, Sun,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useNavigate } from '@/lib/router';
import { cn } from '@/lib/utils';
import { LOCALES, useI18n } from '@/lib/i18n';
import { MESSAGES } from '@/lib/i18n/messages';
import { Button } from '@/components/ui/button';
import Avatar from '@/components/ui/avatar';
import AccountLayout, { useUserProfile } from '../components/Account/AccountLayout';
import UserContext from '../components/UserContextComponent';
import db, { auth, storage } from '../utils/firebase-init';

function Segmented<T extends string>({ value, options, onChange }: {
  value: T;
  options: { value: T; label: string; icon?: typeof Sun }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-[4px] rounded-[14px] bg-muted p-[4px]">
      {options.map(({ value: optionValue, label, icon: Icon }) => (
        <button
          key={optionValue}
          type="button"
          onClick={() => onChange(optionValue)}
          className={cn(
            'inline-flex h-[34px] items-center gap-[6px] rounded-[10px] border-0 px-[14px] text-[14px] font-semibold cursor-pointer transition-all',
            value === optionValue ? 'bg-card text-foreground shadow-card' : 'bg-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {Icon && <Icon className="size-[15px]" />}
          {label}
        </button>
      ))}
    </div>
  );
}

function Profile() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();
  const user = useContext(UserContext);
  const profile = useUserProfile();
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState('');
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => { if (!editingName) setName(profile?.name ?? ''); }, [profile?.name, editingName]);

  async function uploadPhoto(file: File | undefined) {
    if (!file || !user.uid || !auth.currentUser) return;
    setUploading(true);
    try {
      const imgRef = ref(storage, `profileImages/${user.uid}-${Date.now()}-${file.name}`);
      await uploadBytes(imgRef, file);
      const url = await getDownloadURL(imgRef);
      await updateDoc(doc(db, 'users', user.uid), { photo_url: url });
      await updateProfile(auth.currentUser, { photoURL: url });
    } catch (error) {
      toast.error(t('common.error'), { description: String(error) });
    } finally {
      setUploading(false);
    }
  }

  async function saveName() {
    const trimmed = name.trim();
    setEditingName(false);
    if (!trimmed || !user.uid || !auth.currentUser || trimmed === profile?.name) return;
    await updateDoc(doc(db, 'users', user.uid), { name: trimmed });
    await updateProfile(auth.currentUser, { displayName: trimmed });
  }

  const photo = profile?.photo_url || user.photoURL;
  const stats = [
    { icon: Plane, label: t('profile.stats.schedules'), value: profile?.owned_schedule_ids?.length ?? 0 },
    { icon: NotebookPen, label: t('profile.stats.articles'), value: profile?.owned_article_ids?.length ?? 0 },
    {
      icon: Heart,
      label: t('profile.stats.favorites'),
      value: (profile?.loved_article_ids?.length ?? 0)
        + (profile?.loved_attraction_ids?.length ?? 0),
    },
  ];

  return (
    <AccountLayout title={t('profile.title')} description={t('profile.description')}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[20px] max-laptop:grid-cols-1">
        {/* Passport card */}
        <section className="relative overflow-hidden rounded-[28px] border-holo p-[28px] shadow-card">
          <div className="pointer-events-none absolute -right-[60px] -top-[60px] h-[200px] w-[200px] rounded-full bg-holo opacity-25 blur-[40px]" />
          <p className="relative m-0 text-[11px] font-semibold uppercase tracking-[0.2em] text-holo w-fit">
            Passport · Bon Voyage
          </p>
          <div className="relative mt-[20px] flex items-center gap-[20px] max-mobile:flex-col max-mobile:text-center">
            <label
              htmlFor="profile-photo-input"
              className="group relative h-[112px] w-[112px] shrink-0 cursor-pointer rounded-full bg-holo p-[3px]"
              title={t('profile.changePhoto')}
            >
              <Avatar src={photo} name={profile?.name || user.displayName || user.email} decorative className="h-full w-full" />
              <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                {uploading ? <Loader2 className="size-[22px] animate-spin" /> : <Camera className="size-[22px]" />}
              </span>
              <span className="absolute -bottom-[2px] -right-[2px] inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-holo text-white shadow-glow ring-2 ring-card">
                <Camera className="size-[16px]" />
              </span>
              <input
                id="profile-photo-input"
                type="file"
                accept="image/*"
                aria-label={t('profile.changePhoto')}
                className="hidden"
                onChange={(e) => uploadPhoto(e.target.files?.[0])}
              />
            </label>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[12px] font-semibold text-muted-foreground">{t('profile.name')}</p>
              {editingName ? (
                <form className="mt-[4px] flex gap-[6px]" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
                  <input
                    // eslint-disable-next-line jsx-a11y/no-autofocus
                    autoFocus
                    value={name}
                    maxLength={30}
                    onChange={(e) => setName(e.target.value)}
                    className="h-[40px] min-w-0 flex-1 rounded-[10px] border border-solid border-primary bg-background px-[10px] text-[18px] font-bold text-foreground outline-none shadow-glow"
                  />
                  <Button type="submit" size="icon" aria-label={t('common.confirm')}><Check /></Button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="group mt-[2px] inline-flex max-w-full items-center gap-[8px] border-0 bg-transparent p-0 text-left cursor-pointer"
                >
                  <span className="truncate font-display text-[26px] font-bold text-foreground">
                    {profile?.name || user.displayName || t('account.traveler')}
                  </span>
                  <Pencil className="size-[15px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              )}
              <p className="m-0 mt-[10px] text-[12px] font-semibold text-muted-foreground">{t('profile.email')}</p>
              <p className="m-0 mt-[2px] truncate text-[15px] text-foreground">{profile?.email || user.email}</p>
            </div>
          </div>
          <div className="relative mt-[24px] grid grid-cols-3 gap-[10px]">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-[16px] bg-muted px-[12px] py-[14px] text-center">
                <Icon className="mx-auto size-[18px] text-brand" />
                <p className="m-0 mt-[6px] font-display text-[24px] font-bold text-foreground">{value}</p>
                <p className="m-0 text-[12px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Preferences */}
        <section className="flex flex-col gap-[22px] rounded-[28px] bg-card p-[28px] shadow-card outline outline-border">
          <h2 className="m-0 font-display text-[20px] font-bold text-foreground">{t('profile.preferences')}</h2>
          <div>
            <p className="m-0 mb-[10px] text-[13px] font-semibold text-muted-foreground">{t('profile.language')}</p>
            <Segmented
              value={locale}
              onChange={setLocale}
              options={LOCALES.map((code) => ({ value: code, label: MESSAGES[code]['lang.name'] }))}
            />
          </div>
          <div>
            <p className="m-0 mb-[10px] text-[13px] font-semibold text-muted-foreground">{t('profile.theme')}</p>
            <Segmented
              value={(mounted ? theme : 'system') ?? 'system'}
              onChange={setTheme}
              options={[
                { value: 'light', label: t('profile.theme.light'), icon: Sun },
                { value: 'dark', label: t('profile.theme.dark'), icon: Moon },
                { value: 'system', label: t('profile.theme.system'), icon: Monitor },
              ]}
            />
          </div>
          <label htmlFor="show-on-guides" className="flex cursor-pointer items-start gap-[12px]">
            <input
              id="show-on-guides"
              type="checkbox"
              checked={Boolean(profile?.show_on_guides)}
              onChange={(e) => {
                if (!user.uid) return;
                updateDoc(doc(db, 'users', user.uid), { show_on_guides: e.target.checked });
              }}
              className="mt-[3px] size-[18px] shrink-0 cursor-pointer accent-[var(--primary)]"
            />
            <span>
              <span className="block text-[14px] font-semibold text-foreground">{t('profile.showOnGuides')}</span>
              <span className="mt-[2px] block text-[13px] leading-[1.6] text-muted-foreground">{t('profile.showOnGuidesHint')}</span>
            </span>
          </label>
          <Button
            variant="outline"
            className="mt-auto w-fit"
            onClick={() => signOut(auth).then(() => navigate({ pathname: '/' }))}
          >
            <LogOut />
            {t('nav.signOut')}
          </Button>
        </section>
      </div>
    </AccountLayout>
  );
}

export default Profile;
