// Security rules tests. Run with `pnpm test:rules` (starts the Firestore and
// Storage emulators; needs Java). Each case mirrors a read or write the app makes.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, query,
  setDoc, updateDoc, where,
} from 'firebase/firestore';

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-bonvoyage',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync('firebase/storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
after(() => env.cleanup());

const user = (uid) => ({
  uid,
  db: env.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore(),
  storage: storageClient(uid),
});
const guest = () => ({ db: env.unauthenticatedContext().firestore(), storage: storageClient() });

// The firebase 9 Storage SDK never resolves uploads under Node 22, so storage
// cases call the emulator's REST API with the same unsigned token the SDK would send.
const BUCKET = 'demo-bonvoyage.appspot.com';
function mockToken(uid) {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({
    iss: 'https://securetoken.google.com/demo-bonvoyage', aud: 'demo-bonvoyage',
    iat: now, exp: now + 3600, auth_time: now, sub: uid, user_id: uid,
    firebase: { sign_in_provider: 'custom', identities: {} },
  })}.`;
}
function storageClient(uid) {
  const headers = uid ? { Authorization: `Firebase ${mockToken(uid)}` } : {};
  const expectOk = async (res) => {
    if (res.status === 403) throw Object.assign(new Error('storage 403'), { code: 'permission-denied' });
    if (!res.ok) throw new Error(`storage ${res.status}`);
    return res;
  };
  return {
    // Multipart, like the SDK: the metadata part carries the content type.
    upload: (path, contentType) => {
      const boundary = 'rules-test';
      const body = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=utf-8\r\n\r\n`
          + `${JSON.stringify({ name: path, contentType })}\r\n`
          + `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`),
        Buffer.from([137, 80, 78, 71]),
        Buffer.from(`\r\n--${boundary}--`),
      ]);
      return fetch(`http://127.0.0.1:9199/v0/b/${BUCKET}/o?name=${encodeURIComponent(path)}`, {
        method: 'POST',
        headers: {
          ...headers,
          'X-Goog-Upload-Protocol': 'multipart',
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }).then(expectOk);
    },
    read: (path) => fetch(`http://127.0.0.1:9199/v0/b/${BUCKET}/o/${encodeURIComponent(path)}`, { headers })
      .then(expectOk),
  };
}

const profile = (uid, extra = {}) => ({
  user_id: uid,
  email: `${uid}@example.com`,
  name: uid,
  owned_schedule_ids: [],
  owned_article_ids: [],
  loved_attraction_ids: [],
  loved_article_ids: [],
  ...extra,
});

/** alice owns trip t1 (members alice, bob) with chat room c1; carol is a stranger. */
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), profile('alice', { owned_schedule_ids: ['t1'] }));
    await setDoc(doc(db, 'users/bob'), profile('bob', { owned_schedule_ids: ['t1'] }));
    await setDoc(doc(db, 'users/carol'), profile('carol'));
    await setDoc(doc(db, 'schedules/t1'), {
      schedule_id: 't1', schedule_creator_user_id: 'alice', title: 'Trip', members: ['alice', 'bob'],
      deleted: false, trip_days: [],
    });
    await setDoc(doc(db, 'chat_rooms/c1'), {
      chat_room_id: 'c1', schedule_id: 't1', creator_user_id: 'alice', messages: [],
    });
    await setDoc(doc(db, 'articles/pub'), {
      article_id: 'pub', article_creator_user_id: 'alice', status: 'published', article_title: 'x',
    });
    await setDoc(doc(db, 'articles/draft'), {
      article_id: 'draft', article_creator_user_id: 'alice', status: 'draft', article_title: 'x',
    });
  });
});

describe('signed-out visitors', () => {
  test('cannot read users, trips or chats', async () => {
    const { db } = guest();
    await assertFails(getDoc(doc(db, 'users/alice')));
    await assertFails(getDocs(collection(db, 'users')));
    await assertFails(getDoc(doc(db, 'schedules/t1')));
    await assertFails(getDocs(query(collection(db, 'chat_rooms'), where('schedule_id', '==', 't1'))));
  });
  test('can read published stories and the place cache, not drafts', async () => {
    const { db } = guest();
    await assertSucceeds(getDoc(doc(db, 'articles/pub')));
    await assertSucceeds(getDocs(query(collection(db, 'articles'), where('status', '==', 'published'))));
    await assertFails(getDoc(doc(db, 'articles/draft')));
    await assertFails(getDocs(collection(db, 'articles')));
    await assertSucceeds(getDoc(doc(db, 'place_info/p1')));
  });
  test('cannot write anything', async () => {
    const { db } = guest();
    await assertFails(setDoc(doc(db, 'place_info/p1'), { name: 'x' }));
    await assertFails(setDoc(doc(db, 'users/mallory'), profile('mallory')));
  });
});

describe('users', () => {
  test('sign-up creates only your own profile', async () => {
    const { db } = user('dave');
    await assertSucceeds(setDoc(doc(db, 'users/dave'), profile('dave')));
    await assertFails(setDoc(doc(db, 'users/erin'), profile('erin')));
  });
  test('you edit your own profile, not others', async () => {
    const { db } = user('carol');
    await assertSucceeds(updateDoc(doc(db, 'users/carol'), { name: 'C', loved_article_ids: arrayUnion('pub') }));
    await assertFails(updateDoc(doc(db, 'users/carol'), { user_id: 'alice' }));
    await assertFails(updateDoc(doc(db, 'users/alice'), { name: 'hacked' }));
    await assertFails(deleteDoc(doc(db, 'users/carol')));
  });
  test('invite lookup by email works with limit(1); bulk listing does not', async () => {
    const { db } = user('alice');
    await assertSucceeds(getDocs(query(collection(db, 'users'), where('email', '==', 'carol@example.com'), limit(1))));
    await assertFails(getDocs(collection(db, 'users')));
    await assertSucceeds(getDoc(doc(db, 'users/bob')));
  });
  test('a trip member can add that trip to the invitee', async () => {
    const { db } = user('bob');
    await assertSucceeds(updateDoc(doc(db, 'users/carol'), { owned_schedule_ids: arrayUnion('t1') }));
  });
  test('a stranger cannot add a trip to someone, or touch other fields', async () => {
    const carol = user('carol');
    await assertFails(updateDoc(doc(carol.db, 'users/bob'), { owned_schedule_ids: arrayUnion('t1') }));
    const bob = user('bob');
    await assertFails(updateDoc(doc(bob.db, 'users/carol'), { owned_schedule_ids: arrayUnion('nope') }));
    await assertFails(updateDoc(doc(bob.db, 'users/carol'), { owned_schedule_ids: arrayUnion('t1'), name: 'x' }));
    await assertFails(updateDoc(doc(bob.db, 'users/alice'), { owned_schedule_ids: arrayRemove('t1') }));
  });
});

describe('schedules', () => {
  test('members read and edit; strangers cannot', async () => {
    const bob = user('bob');
    await assertSucceeds(getDoc(doc(bob.db, 'schedules/t1')));
    await assertSucceeds(updateDoc(doc(bob.db, 'schedules/t1'), { trip_days: [{ places: [] }] }));
    const carol = user('carol');
    await assertFails(getDoc(doc(carol.db, 'schedules/t1')));
    await assertFails(updateDoc(doc(carol.db, 'schedules/t1'), { title: 'mine' }));
    await assertFails(updateDoc(doc(carol.db, 'schedules/t1'), { members: arrayUnion('carol') }));
  });
  test('creating a trip makes you its creator and only member', async () => {
    const { db } = user('carol');
    await assertSucceeds(setDoc(doc(db, 'schedules/t2'), {
      schedule_id: 't2', schedule_creator_user_id: 'carol', members: ['carol'], deleted: false, trip_days: [],
    }));
    await assertFails(setDoc(doc(db, 'schedules/t3'), {
      schedule_id: 't3', schedule_creator_user_id: 'alice', members: ['carol'], deleted: false, trip_days: [],
    }));
    await assertFails(setDoc(doc(db, 'schedules/t4'), {
      schedule_id: 't4', schedule_creator_user_id: 'carol', members: ['carol', 'bob'], deleted: false, trip_days: [],
    }));
  });
  test('members invite; only the creator removes others; anyone may leave', async () => {
    const bob = user('bob');
    await assertSucceeds(updateDoc(doc(bob.db, 'schedules/t1'), { members: arrayUnion('carol') }));
    await assertFails(updateDoc(doc(bob.db, 'schedules/t1'), { members: arrayRemove('carol') }));
    await assertFails(updateDoc(doc(bob.db, 'schedules/t1'), { members: arrayRemove('alice') }));
    await assertFails(updateDoc(doc(bob.db, 'schedules/t1'), { schedule_creator_user_id: 'bob' }));
    const alice = user('alice');
    await assertSucceeds(updateDoc(doc(alice.db, 'schedules/t1'), { members: arrayRemove('carol') }));
    await assertSucceeds(updateDoc(doc(bob.db, 'schedules/t1'), { members: arrayRemove('bob') }));
  });
  test('soft delete by a member; hard delete only by the creator', async () => {
    await assertSucceeds(updateDoc(doc(user('bob').db, 'schedules/t1'), { deleted: true }));
    await assertFails(deleteDoc(doc(user('bob').db, 'schedules/t1')));
    await assertSucceeds(deleteDoc(doc(user('alice').db, 'schedules/t1')));
  });
});

describe('chat_rooms', () => {
  const chatQuery = (db) => query(collection(db, 'chat_rooms'), where('schedule_id', '==', 't1'));
  const message = (uid) => ({ user_id: uid, message: 'hi', sent_time: new Date(), unread: false });

  test('members read the trip chat and post as themselves', async () => {
    const { db } = user('bob');
    await assertSucceeds(getDocs(chatQuery(db)));
    await assertSucceeds(updateDoc(doc(db, 'chat_rooms/c1'), { messages: arrayUnion(message('bob')) }));
    await assertFails(updateDoc(doc(db, 'chat_rooms/c1'), { messages: arrayUnion(message('alice')) }));
    await assertFails(updateDoc(doc(db, 'chat_rooms/c1'), { schedule_id: 'other' }));
  });
  test('strangers cannot read or post', async () => {
    const { db } = user('carol');
    await assertFails(getDocs(chatQuery(db)));
    await assertFails(updateDoc(doc(db, 'chat_rooms/c1'), { messages: arrayUnion(message('carol')) }));
  });
  test('the trip creator creates its chat room', async () => {
    await assertSucceeds(setDoc(doc(user('alice').db, 'chat_rooms/c2'), {
      chat_room_id: 'c2', schedule_id: 't1', creator_user_id: 'alice', messages: [],
    }));
    await assertFails(setDoc(doc(user('carol').db, 'chat_rooms/c3'), {
      chat_room_id: 'c3', schedule_id: 't1', creator_user_id: 'carol', messages: [],
    }));
  });
});

describe('articles', () => {
  test('authors manage their own stories', async () => {
    const alice = user('alice');
    await assertSucceeds(getDoc(doc(alice.db, 'articles/draft')));
    await assertSucceeds(updateDoc(doc(alice.db, 'articles/draft'), { status: 'published' }));
    await assertSucceeds(setDoc(doc(alice.db, 'articles/new'), {
      article_id: 'new', article_creator_user_id: 'alice', status: 'draft',
    }));
    await assertSucceeds(deleteDoc(doc(alice.db, 'articles/new')));
  });
  test('others can read published stories only, and edit none', async () => {
    const carol = user('carol');
    await assertSucceeds(getDoc(doc(carol.db, 'articles/pub')));
    await assertFails(getDoc(doc(carol.db, 'articles/draft')));
    await assertFails(updateDoc(doc(carol.db, 'articles/pub'), { article_title: 'defaced' }));
    await assertFails(deleteDoc(doc(carol.db, 'articles/pub')));
    await assertFails(setDoc(doc(carol.db, 'articles/fake'), {
      article_id: 'fake', article_creator_user_id: 'alice', status: 'published',
    }));
  });
});

describe('place caches', () => {
  test('signed-in users write the cache with web links only', async () => {
    const { db } = user('carol');
    await assertSucceeds(setDoc(doc(db, 'place_info/p1'), { name: 'X', website: 'https://example.com', url: 'https://maps.google.com/?cid=1' }, { merge: true }));
    await assertFails(setDoc(doc(db, 'place_info/p2'), { website: 'javascript:alert(1)' }));
    await assertSucceeds(setDoc(doc(db, 'attractions/p1'), { place_id: 'p1', place_title: 'X', place_url: 'https://example.com/a.jpg' }));
    await assertFails(setDoc(doc(db, 'attractions/p1'), { place_id: 'other' }));
    await assertSucceeds(getDoc(doc(db, 'attractions/p1')));
  });
});

describe('storage', () => {
  beforeEach(() => env.clearStorage());

  test('profile photos go under your own uid prefix', async () => {
    const { storage } = user('alice');
    await assertSucceeds(storage.upload('profileImages/alice-1-me.png', 'image/png'));
    await assertSucceeds(storage.read('profileImages/alice-1-me.png'));
    await assertFails(storage.upload('profileImages/bob-1-me.png', 'image/png'));
    await assertFails(storage.upload('profileImages/alice-2-me.html', 'text/html'));
  });
  test('story photos go under images/{uid}/ and cannot be overwritten', async () => {
    const { storage } = user('alice');
    await assertSucceeds(storage.upload('images/alice/1-a.png', 'image/png'));
    await assertFails(storage.upload('images/alice/1-a.png', 'image/png'));
    await assertFails(storage.upload('images/bob/1-a.png', 'image/png'));
    await assertFails(storage.upload('images/legacy.png', 'image/png'));
  });
  test('signed-out visitors cannot upload or read', async () => {
    await assertSucceeds(user('alice').storage.upload('images/alice/2-a.png', 'image/png'));
    const { storage } = guest();
    await assertFails(storage.upload('images/alice/3-a.png', 'image/png'));
    await assertFails(storage.read('images/alice/2-a.png'));
  });
});
