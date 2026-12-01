// Seeds demo travellers and their published stories into Firestore.
//
//   node scripts/seed-stories.mjs --dry   # only resolve photos, write nothing
//   node scripts/seed-stories.mjs         # create accounts and write data
//
// Each persona gets a Firebase Auth account (random password, not stored), a
// profile, one trip per story (with a chat room) and the published story.
// Every document is tagged `seed: true` so it can be found and removed later.
// Personas whose email already exists are skipped, so re-running is safe.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile,
} from 'firebase/auth';
import {
  getFirestore, doc, collection, setDoc, updateDoc, arrayUnion, Timestamp,
} from 'firebase/firestore';
import { PERSONAS, STORIES } from './seed/stories.mjs';

const DRY = process.argv.includes('--dry');

function readEnv() {
  const text = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  return Object.fromEntries(text.split('\n')
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => {
      const i = line.indexOf('=');
      return [line.slice(0, i), line.slice(i + 1).trim().replace(/^'(.*)'$/, '$1')];
    }));
}

async function resolveImages(titles) {
  const out = {};
  const list = [...titles];
  for (let i = 0; i < list.length; i += 20) {
    const params = new URLSearchParams({
      action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '1280',
      redirects: '1', format: 'json', titles: list.slice(i, i + 20).join('|'),
    });
    const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
      headers: { 'User-Agent': 'bon-voyage-dev/1.0 (seed script)' },
    });
    const data = await res.json();
    const back = new Map();
    for (const { from, to } of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) {
      back.set(to, back.get(from) ?? from);
    }
    for (const page of Object.values(data.query.pages)) {
      const title = back.get(page.title) ?? page.title;
      if (page.thumbnail?.source) out[title] = page.thumbnail.source.split('?')[0];
    }
  }
  return out;
}

const titles = new Set(STORIES.flatMap((s) => [s.cover, ...s.days.flat().map((p) => p.wiki)]));
const images = await resolveImages(titles);
const missing = [...titles].filter((t) => !images[t]);
console.log(`Photos: ${Object.keys(images).length}/${titles.size} resolved`);
if (missing.length) console.log('  missing:', missing.join(', '));
if (DRY) process.exit(0);

const env = readEnv();
const app = initializeApp({
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);
const img = (title) => images[title] ?? '';

const created = []; // { persona, password, uid, articleIds }

for (const persona of PERSONAS) {
  const password = randomBytes(12).toString('base64url');
  let user;
  try {
    ({ user } = await createUserWithEmailAndPassword(auth, persona.email, password));
  } catch (error) {
    console.log(`- ${persona.name}: skipped (${error.code})`);
    continue;
  }
  await updateProfile(user, { displayName: persona.name, photoURL: persona.photo });
  await setDoc(doc(db, 'users', user.uid), {
    user_id: user.uid,
    email: persona.email,
    name: persona.name,
    photo_url: persona.photo,
    owned_schedule_ids: [],
    owned_article_ids: [],
    loved_attraction_ids: [],
    loved_article_ids: [],
    seed: true,
  });

  const articleIds = [];
  for (const story of STORIES.filter((s) => s.author === persona.key)) {
    const start = new Date(`${story.date}T00:00:00`);
    const end = new Date(start.getTime() + (story.days.length - 1) * 86400000);
    const ymd = (d) => d.toISOString().slice(0, 10);

    const scheduleRef = doc(collection(db, 'schedules'));
    await setDoc(scheduleRef, {
      schedule_id: scheduleRef.id,
      schedule_creator_user_id: user.uid,
      title: story.title,
      embark_date: ymd(start),
      end_date: ymd(end),
      trip_days: story.days.map((places) => ({
        places: places.map((p) => ({ place_title: p.title, place_address: p.wiki, stay_time: 90 })),
      })),
      members: [user.uid],
      deleted: false,
      seed: true,
    });
    const chatRef = doc(collection(db, 'chat_rooms'));
    await setDoc(chatRef, {
      chat_room_id: chatRef.id, schedule_id: scheduleRef.id, messages: [], creator_user_id: user.uid, seed: true,
    });

    const articleRef = doc(collection(db, 'articles'));
    await setDoc(articleRef, {
      article_id: articleRef.id,
      article_title: story.title,
      article_creator_user_id: user.uid,
      schedule_id: scheduleRef.id,
      status: 'published',
      cover_img: img(story.cover),
      summary: story.summary,
      author: persona.name,
      time: Timestamp.fromDate(new Date(end.getTime() + 3 * 86400000)),
      trip_days: story.days.map((places) => ({
        places: places.map((p) => ({
          place_title: p.title,
          place_description: p.desc,
          place_imgs: img(p.wiki) ? [img(p.wiki)] : [],
        })),
      })),
      seed: true,
    });
    articleIds.push(articleRef.id);
    await updateDoc(doc(db, 'users', user.uid), {
      owned_schedule_ids: arrayUnion(scheduleRef.id),
      owned_article_ids: arrayUnion(articleRef.id),
    });
  }
  console.log(`+ ${persona.name}: ${articleIds.length} stories`);
  created.push({ persona, password, uid: user.uid, articleIds });
  await signOut(auth);
}

// Each new persona favourites a few stories written by the others.
const allArticles = created.flatMap((c) => c.articleIds.map((id) => ({ id, uid: c.uid })));
for (const c of created) {
  await signInWithEmailAndPassword(auth, c.persona.email, c.password);
  const others = allArticles.filter((a) => a.uid !== c.uid).map((a) => a.id);
  const picks = others.sort(() => Math.random() - 0.5).slice(0, 3);
  if (picks.length) await updateDoc(doc(db, 'users', c.uid), { loved_article_ids: arrayUnion(...picks) });
  await signOut(auth);
}

console.log(`Done: ${created.length} personas, ${allArticles.length} stories.`);
await deleteApp(app);
process.exit(0);
