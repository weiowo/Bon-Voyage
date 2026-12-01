'use client';

import React, {
  useContext, useEffect, useLayoutEffect, useRef, useState,
} from 'react';
import {
  arrayUnion, collection, doc, onSnapshot, query, updateDoc, where, type Timestamp,
} from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, SendHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import Avatar from '@/components/ui/avatar';
import UserContext from '../UserContextComponent';
import { useMembers } from '../../lib/account-data';
import db from '../../utils/firebase-init';
import type { ChatMessage, ChatRoom } from '../../types';

const toDate = (value: Date | Timestamp) => (value instanceof Date ? value : value.toDate());

function timeLabel(value: Date | Timestamp, locale: string) {
  return toDate(value).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** Floating chat for everyone on a trip, stored in `chat_rooms`. */
export default function TripChat({ scheduleId }: { scheduleId: string }) {
  const user = useContext(UserContext);
  const { t, locale } = useI18n();
  const [room, setRoom] = useState<ChatRoom>();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [seen, setSeen] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const seenKey = `chat-seen:${scheduleId}`;
  const members = useMembers(scheduleId);
  // Current names and photos from profiles; older messages may have saved an
  // empty name, and people rename themselves.
  const people = new Map(members.map((m) => [m.user_id, m]));
  const nameOf = (id: string, saved?: string) => people.get(id)?.name
    || saved || people.get(id)?.email?.split('@')[0] || t('account.traveler');
  const photoOf = (id: string, saved?: string) => people.get(id)?.photo_url || saved || '';

  useEffect(() => {
    try { setSeen(Number(localStorage.getItem(seenKey)) || 0); } catch { /* storage unavailable */ }
    return onSnapshot(
      query(collection(db, 'chat_rooms'), where('schedule_id', '==', scheduleId)),
      (snap) => setRoom(snap.docs[0]?.data() as ChatRoom | undefined),
    );
  }, [scheduleId, seenKey]);

  const messages = room?.messages ?? [];

  // While open, everything is read; remember that per trip.
  useEffect(() => {
    if (!open) return;
    setSeen(messages.length);
    try {
      localStorage.setItem(seenKey, String(messages.length));
    } catch { /* storage unavailable */ }
  }, [open, messages.length, seenKey]);

  useLayoutEffect(() => {
    if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [open, messages.length]);

  const unread = Math.max(0, messages.length - seen);

  async function send() {
    const text = draft.trim();
    if (!text || !room?.chat_room_id || !user.uid) return;
    setDraft('');
    const message: ChatMessage = {
      user_id: user.uid,
      user_name: nameOf(user.uid, user.displayName ?? undefined),
      message: text,
      sent_time: new Date(),
      photo_url: photoOf(user.uid, user.photoURL ?? undefined),
      unread: false,
    };
    await updateDoc(doc(db, 'chat_rooms', room.chat_room_id), { messages: arrayUnion(message) });
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className={`fixed bottom-[96px] right-[24px] z-[120] flex h-[min(520px,70vh)] w-[360px]
              max-w-[calc(100vw-24px)] origin-bottom-right flex-col overflow-hidden rounded-[24px]
              border-holo shadow-card max-tablet:right-[12px] max-tablet:bottom-[140px] max-tablet:h-[min(520px,calc(100vh-220px))]`}
          >
            <header className="flex items-center gap-[10px] bg-holo px-[16px] py-[12px] text-white">
              <MessageCircle className="size-[18px] shrink-0" />
              <div className="min-w-0 flex-1 text-left">
                <h2 className="m-0 text-[15px] font-bold leading-tight">{t('chat.title')}</h2>
                {members.length > 0 && (
                  <p className="m-0 truncate text-[12px] text-white/85">
                    {members.map((m) => (m.user_id === user.uid ? t('chat.you') : nameOf(m.user_id))).join('、')}
                  </p>
                )}
              </div>
              {members.length > 0 && (
                <span className="flex shrink-0 -space-x-[8px]">
                  {members.slice(0, 4).map((m) => (
                    <span key={m.user_id} title={nameOf(m.user_id)} className="inline-flex">
                      <Avatar
                        src={photoOf(m.user_id)}
                        name={nameOf(m.user_id)}
                        className="h-[26px] w-[26px] ring-2 ring-white/70"
                      />
                    </span>
                  ))}
                </span>
              )}
              <button
                type="button"
                aria-label={t('common.close')}
                onClick={() => setOpen(false)}
                className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border-0 bg-white/20 text-white cursor-pointer hover:bg-white/30"
              >
                <X className="size-[16px]" />
              </button>
            </header>

            <div ref={listRef} className="flex flex-1 flex-col gap-[10px] overflow-y-auto bg-background px-[14px] py-[16px]">
              {messages.length === 0 && (
                <p className="m-auto max-w-[220px] text-center text-[14px] leading-[1.6] text-muted-foreground">
                  {t('chat.empty')}
                </p>
              )}
              {messages.map((msg, index) => {
                const mine = msg.user_id === user.uid;
                const prev = messages[index - 1];
                const grouped = prev?.user_id === msg.user_id;
                return (
                  <div
                    key={`${msg.user_id}-${toDate(msg.sent_time).getTime()}-${msg.message}`}
                    className={cn('flex items-end gap-[8px]', mine && 'flex-row-reverse', grouped && '-mt-[6px]')}
                  >
                    {!mine && (
                      <Avatar
                        src={photoOf(msg.user_id, msg.photo_url)}
                        name={nameOf(msg.user_id, msg.user_name)}
                        decorative
                        className={cn('h-[28px] w-[28px]', grouped && 'invisible')}
                      />
                    )}
                    <div className={cn('flex max-w-[75%] flex-col', mine ? 'items-end' : 'items-start')}>
                      {!grouped && (
                        <span className={cn('mb-[2px] text-[11px] font-semibold text-muted-foreground', mine ? 'mr-[4px]' : 'ml-[4px]')}>
                          {mine ? t('chat.you') : nameOf(msg.user_id, msg.user_name)}
                        </span>
                      )}
                      <div
                        className={cn(
                          'whitespace-pre-wrap break-words rounded-[18px] px-[13px] py-[8px] text-left text-[14px] leading-[1.5]',
                          mine
                            ? 'rounded-br-[6px] bg-holo text-white'
                            : 'rounded-bl-[6px] bg-card text-foreground shadow-card outline outline-border',
                        )}
                      >
                        {msg.message}
                      </div>
                      <span className="mx-[4px] mt-[2px] text-[10px] text-muted-foreground">
                        {timeLabel(msg.sent_time, locale)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              className="flex items-center gap-[8px] border-t border-solid border-border border-x-0 border-b-0 bg-card p-[10px]"
              onSubmit={(e) => { e.preventDefault(); send(); }}
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t('chat.placeholder')}
                className="h-[42px] min-w-0 flex-1 rounded-full border border-solid border-input bg-background px-[16px] text-[14px] text-foreground outline-none focus:border-primary"
              />
              <button
                type="submit"
                aria-label={t('chat.send')}
                disabled={!draft.trim()}
                className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border-0 bg-holo text-white cursor-pointer transition-all hover:shadow-glow disabled:opacity-40 disabled:cursor-default"
              >
                <SendHorizontal className="size-[18px]" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={open ? t('common.close') : t('chat.title')}
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className={`fixed bottom-[24px] right-[24px] z-[120] inline-flex h-[58px] w-[58px] items-center
          justify-center rounded-full border-0 bg-holo text-white shadow-glow cursor-pointer
          max-tablet:bottom-[70px] max-tablet:right-[12px]`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'close' : 'chat'}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="inline-flex"
          >
            {open ? <X className="size-[24px]" /> : <MessageCircle className="size-[26px]" />}
          </motion.span>
        </AnimatePresence>
        {!open && unread > 0 && (
          <span className="absolute -right-[2px] -top-[2px] inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-pink px-[6px] text-[12px] font-bold text-white ring-2 ring-background">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </motion.button>
    </>
  );
}
