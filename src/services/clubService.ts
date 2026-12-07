import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ERRAND_CATEGORIES,
  ErrandCategory,
  ErrandRun,
  PACE_MODES,
  PaceMode,
  ROUTE_DIFFICULTIES,
  RouteDifficulty,
  RunRsvp,
  RunStatus,
  RunTimeLog,
  SavedRoute,
  VALIDATION_LIMITS,
} from '../types/club';

function clampString(val: string | null | undefined, maxLen: number, fallback = ''): string {
  const clean = (val ?? fallback).trim();
  return clean.slice(0, maxLen);
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: unknown }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

function getSafeUserProfile(user: User) {
  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || 'Night Runner',
    VALIDATION_LIMITS.displayNameMax,
    'Night Runner'
  );
  const photoURL = clampString(user.photoURL, VALIDATION_LIMITS.photoUrlMax, '');
  const rawEmail = user.email || user.providerData?.[0]?.email || `${user.uid}@users.local`;
  const email = clampString(rawEmail, 254, `${user.uid}@users.local`);
  return { displayName, photoURL, email };
}

const syncInFlight = new Map<string, Promise<void>>();

export function syncSignedInUser(user: User): Promise<void> {
  const existingPromise = syncInFlight.get(user.uid);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    await user.getIdToken();
    if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
      return;
    }

    const { displayName, photoURL, email } = getSafeUserProfile(user);
    const userPath = `users/${user.uid}`;
    const runnerPath = `runners/${user.uid}`;

    try {
      const userRef = doc(db, 'users', user.uid);
      await runTransaction(db, async (tx) => {
        const existingUser = await tx.get(userRef);
        if (existingUser.exists()) {
          tx.update(userRef, {
            email,
            displayName,
            photoURL,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(userRef, {
            uid: user.uid,
            email,
            displayName,
            photoURL,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }

    try {
      const runnerRef = doc(db, 'runners', user.uid);
      await runTransaction(db, async (tx) => {
        const existingRunner = await tx.get(runnerRef);
        if (existingRunner.exists()) {
          tx.update(runnerRef, {
            displayName,
            photoURL,
            preferredPace: (existingRunner.data().preferredPace as PaceMode) || 'Tempo',
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(runnerRef, {
            uid: user.uid,
            displayName,
            photoURL,
            preferredPace: 'Tempo',
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, runnerPath);
    }
  })().finally(() => {
    syncInFlight.delete(user.uid);
  });

  syncInFlight.set(user.uid, task);
  return task;
}

export interface ClubSnapshotData {
  runs: ErrandRun[];
  rsvps: RunRsvp[];
  runTimes: RunTimeLog[];
  routes: SavedRoute[];
  isSeeded: boolean;
}

export async function fetchClubData(): Promise<ClubSnapshotData> {
  let runs: ErrandRun[] = [];
  let rsvps: RunRsvp[] = [];
  let runTimes: RunTimeLog[] = [];
  let routes: SavedRoute[] = [];
  let isSeeded = false;

  try {
    const runsQ = query(collection(db, 'runs'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(runsQ);
    runs = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        creatorId: String(data.creatorId ?? ''),
        creatorName: String(data.creatorName ?? 'Runner'),
        creatorPhoto: String(data.creatorPhoto ?? ''),
        title: String(data.title ?? ''),
        category: (ERRAND_CATEGORIES.includes(data.category) ? data.category : 'Express Dash') as ErrandCategory,
        destination: String(data.destination ?? ''),
        meetingPoint: String(data.meetingPoint ?? ''),
        routeId: String(data.routeId ?? ''),
        routeTitle: String(data.routeTitle ?? ''),
        departureAt: String(data.departureAt ?? ''),
        distanceKm: Number(data.distanceKm ?? 1),
        maxSpots: Number(data.maxSpots ?? 6),
        rsvpCount: Number(data.rsvpCount ?? 0),
        paceMode: (PACE_MODES.includes(data.paceMode) ? data.paceMode : 'Tempo') as PaceMode,
        notes: String(data.notes ?? ''),
        status: (data.status === 'completed' || data.status === 'cancelled' ? data.status : 'upcoming') as RunStatus,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'runs');
  }

  try {
    const routesQ = query(collection(db, 'routes'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(routesQ);
    routes = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        creatorId: String(data.creatorId ?? ''),
        creatorName: String(data.creatorName ?? 'Runner'),
        creatorPhoto: String(data.creatorPhoto ?? ''),
        title: String(data.title ?? ''),
        distanceKm: Number(data.distanceKm ?? 1),
        difficulty: (ROUTE_DIFFICULTIES.includes(data.difficulty) ? data.difficulty : 'Moderate') as RouteDifficulty,
        startLocation: String(data.startLocation ?? ''),
        destination: String(data.destination ?? ''),
        notes: String(data.notes ?? ''),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'routes');
  }

  try {
    const rsvpsQ = query(collection(db, 'run_rsvps'), orderBy('joinedAt', 'asc'), limit(150));
    const snap = await getDocs(rsvpsQ);
    rsvps = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        runId: String(data.runId ?? ''),
        userId: String(data.userId ?? ''),
        displayName: String(data.displayName ?? 'Runner'),
        photoURL: String(data.photoURL ?? ''),
        errandNote: String(data.errandNote ?? ''),
        joinedAtMs: toMillis(data.joinedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'run_rsvps');
  }

  try {
    const timesQ = query(collection(db, 'run_times'), orderBy('recordedAt', 'desc'), limit(150));
    const snap = await getDocs(timesQ);
    runTimes = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId ?? ''),
        runnerName: String(data.runnerName ?? 'Runner'),
        runnerPhoto: String(data.runnerPhoto ?? ''),
        runId: String(data.runId ?? ''),
        title: String(data.title ?? ''),
        category: (ERRAND_CATEGORIES.includes(data.category) ? data.category : 'Express Dash') as ErrandCategory,
        durationSeconds: Number(data.durationSeconds ?? 0),
        distanceKm: Number(data.distanceKm ?? 1),
        recordedAtMs: toMillis(data.recordedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'run_times');
  }

  try {
    const metaSnap = await getDoc(doc(db, 'club_meta', 'seeded'));
    isSeeded = metaSnap.exists();
  } catch {
    isSeeded = false;
  }

  return { runs, rsvps, runTimes, routes, isSeeded };
}

export interface SaveRouteInput {
  title: string;
  distanceKm: number;
  difficulty: RouteDifficulty;
  startLocation: string;
  destination: string;
  notes: string;
}

export async function createSavedRoute(user: User, input: SaveRouteInput): Promise<string> {
  const { displayName, photoURL } = getSafeUserProfile(user);
  const routeId = safeId('route');

  const title = clampString(input.title, VALIDATION_LIMITS.titleMax);
  const startLocation = clampString(input.startLocation, VALIDATION_LIMITS.meetingPointMax);
  const destination = clampString(input.destination, VALIDATION_LIMITS.destinationMax);
  const notes = clampString(input.notes, VALIDATION_LIMITS.notesMax);
  const distanceKm = Math.min(
    VALIDATION_LIMITS.distanceMax,
    Math.max(VALIDATION_LIMITS.distanceMin, Number(input.distanceKm.toFixed(2)))
  );

  if (title.length < VALIDATION_LIMITS.titleMin) {
    throw new Error('Route title must be at least 3 characters.');
  }
  if (startLocation.length < VALIDATION_LIMITS.meetingPointMin) {
    throw new Error('Start location must be at least 2 characters.');
  }

  try {
    await setDoc(doc(db, 'routes', routeId), {
      creatorId: user.uid,
      creatorName: displayName,
      creatorPhoto: photoURL,
      title,
      distanceKm,
      difficulty: input.difficulty,
      startLocation,
      destination,
      notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return routeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `routes/${routeId}`);
  }
}

export async function updateSavedRoute(routeId: string, input: SaveRouteInput): Promise<void> {
  const title = clampString(input.title, VALIDATION_LIMITS.titleMax);
  const startLocation = clampString(input.startLocation, VALIDATION_LIMITS.meetingPointMax);
  const destination = clampString(input.destination, VALIDATION_LIMITS.destinationMax);
  const notes = clampString(input.notes, VALIDATION_LIMITS.notesMax);
  const distanceKm = Math.min(
    VALIDATION_LIMITS.distanceMax,
    Math.max(VALIDATION_LIMITS.distanceMin, Number(input.distanceKm.toFixed(2)))
  );

  if (title.length < VALIDATION_LIMITS.titleMin) {
    throw new Error('Route title must be at least 3 characters.');
  }
  if (startLocation.length < VALIDATION_LIMITS.meetingPointMin) {
    throw new Error('Start location must be at least 2 characters.');
  }

  try {
    await updateDoc(doc(db, 'routes', routeId), {
      title,
      distanceKm,
      difficulty: input.difficulty,
      startLocation,
      destination,
      notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `routes/${routeId}`);
  }
}

export async function deleteSavedRoute(routeId: string): Promise<void> {
  try {
    await writeBatch(db).delete(doc(db, 'routes', routeId)).commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `routes/${routeId}`);
  }
}

export interface CreateRunInput {
  title: string;
  category: ErrandCategory;
  destination: string;
  meetingPoint: string;
  routeId?: string;
  routeTitle?: string;
  departureAt: string;
  distanceKm: number;
  maxSpots: number;
  paceMode: PaceMode;
  notes: string;
  hostErrandNote?: string;
}

export async function createErrandRun(user: User, input: CreateRunInput): Promise<string> {
  const { displayName, photoURL } = getSafeUserProfile(user);
  const runId = safeId('run');
  const rsvpId = `${runId}_${user.uid}`;

  const title = clampString(input.title, VALIDATION_LIMITS.titleMax);
  const destination = clampString(input.destination, VALIDATION_LIMITS.destinationMax);
  const meetingPoint = clampString(input.meetingPoint, VALIDATION_LIMITS.meetingPointMax);
  const routeId = clampString(input.routeId, 128, '');
  const routeTitle = clampString(input.routeTitle, VALIDATION_LIMITS.titleMax, '');
  const departureAt = clampString(input.departureAt, 40);
  const notes = clampString(input.notes, VALIDATION_LIMITS.notesMax);
  const hostErrandNote = clampString(input.hostErrandNote || 'Run Lead', VALIDATION_LIMITS.errandNoteMax, 'Run Lead');
  const distanceKm = Math.min(
    VALIDATION_LIMITS.distanceMax,
    Math.max(VALIDATION_LIMITS.distanceMin, Number(input.distanceKm.toFixed(2)))
  );
  const maxSpots = Math.min(
    VALIDATION_LIMITS.maxSpotsMax,
    Math.max(VALIDATION_LIMITS.maxSpotsMin, Math.round(input.maxSpots))
  );

  if (title.length < VALIDATION_LIMITS.titleMin) {
    throw new Error('Run title must be at least 3 characters.');
  }
  if (destination.length < VALIDATION_LIMITS.destinationMin) {
    throw new Error('Destination must be at least 2 characters.');
  }
  if (meetingPoint.length < VALIDATION_LIMITS.meetingPointMin) {
    throw new Error('Meeting point must be at least 2 characters.');
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'runs', runId), {
      creatorId: user.uid,
      creatorName: displayName,
      creatorPhoto: photoURL,
      title,
      category: input.category,
      destination,
      meetingPoint,
      routeId,
      routeTitle,
      departureAt,
      distanceKm,
      maxSpots,
      rsvpCount: 1,
      paceMode: input.paceMode,
      notes,
      status: 'upcoming',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'run_rsvps', rsvpId), {
      runId,
      userId: user.uid,
      displayName,
      photoURL,
      errandNote: hostErrandNote,
      joinedAt: serverTimestamp(),
    });

    await batch.commit();
    return runId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `runs/${runId}`);
  }
}

export async function toggleRunRsvp(
  user: User,
  run: ErrandRun,
  existingRsvp: RunRsvp | undefined,
  errandNote = ''
): Promise<'joined' | 'left'> {
  const { displayName, photoURL } = getSafeUserProfile(user);
  const rsvpId = `${run.id}_${user.uid}`;
  const runRef = doc(db, 'runs', run.id);
  const rsvpRef = doc(db, 'run_rsvps', rsvpId);

  try {
    const batch = writeBatch(db);
    if (existingRsvp) {
      batch.delete(rsvpRef);
      batch.update(runRef, {
        rsvpCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return 'left';
    } else {
      if (run.rsvpCount >= run.maxSpots) {
        throw new Error('This errand run roster is already full.');
      }
      batch.set(rsvpRef, {
        runId: run.id,
        userId: user.uid,
        displayName,
        photoURL,
        errandNote: clampString(errandNote, VALIDATION_LIMITS.errandNoteMax),
        joinedAt: serverTimestamp(),
      });
      batch.update(runRef, {
        rsvpCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return 'joined';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `run_rsvps/${rsvpId}`);
  }
}

export async function updateRsvpErrandNote(
  user: User,
  runId: string,
  errandNote: string
): Promise<void> {
  const { displayName, photoURL } = getSafeUserProfile(user);
  const rsvpId = `${runId}_${user.uid}`;
  try {
    await updateDoc(doc(db, 'run_rsvps', rsvpId), {
      errandNote: clampString(errandNote, VALIDATION_LIMITS.errandNoteMax),
      displayName,
      photoURL,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `run_rsvps/${rsvpId}`);
  }
}

export async function updateRunStatus(
  runId: string,
  status: 'completed' | 'cancelled'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'runs', runId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `runs/${runId}`);
  }
}

export async function deleteErrandRun(user: User, run: ErrandRun): Promise<void> {
  try {
    const batch = writeBatch(db);
    const rsvpId = `${run.id}_${user.uid}`;
    if (run.rsvpCount === 1) {
      batch.delete(doc(db, 'run_rsvps', rsvpId));
    }
    batch.delete(doc(db, 'runs', run.id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `runs/${run.id}`);
  }
}

export interface LogTimeInput {
  runId?: string;
  title: string;
  category: ErrandCategory;
  durationSeconds: number;
  distanceKm: number;
}

export async function logRunTime(user: User, input: LogTimeInput): Promise<string> {
  const { displayName, photoURL } = getSafeUserProfile(user);
  const timeId = safeId('pb');
  const title = clampString(input.title, VALIDATION_LIMITS.titleMax);
  const durationSeconds = Math.min(
    VALIDATION_LIMITS.durationMaxSeconds,
    Math.max(VALIDATION_LIMITS.durationMinSeconds, Math.round(input.durationSeconds))
  );
  const distanceKm = Math.min(
    VALIDATION_LIMITS.distanceMax,
    Math.max(VALIDATION_LIMITS.distanceMin, Number(input.distanceKm.toFixed(2)))
  );
  const runId = clampString(input.runId, 128, '');

  if (title.length < VALIDATION_LIMITS.timeTitleMin) {
    throw new Error('Errand title must be at least 2 characters.');
  }

  try {
    await setDoc(doc(db, 'run_times', timeId), {
      userId: user.uid,
      runnerName: displayName,
      runnerPhoto: photoURL,
      runId,
      title,
      category: input.category,
      durationSeconds,
      distanceKm,
      recordedAt: serverTimestamp(),
    });
    return timeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `run_times/${timeId}`);
  }
}

export async function deleteRunTime(timeId: string): Promise<void> {
  try {
    await writeBatch(db).delete(doc(db, 'run_times', timeId)).commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `run_times/${timeId}`);
  }
}

export async function seedStarterClubData(user: User): Promise<void> {
  const metaRef = doc(db, 'club_meta', 'seeded');
  try {
    const existing = await getDoc(metaRef);
    if (existing.exists()) return;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'club_meta/seeded');
  }

  const { displayName, photoURL } = getSafeUserProfile(user);
  const now = Date.now();
  const plusHours = (h: number) => new Date(now + h * 3600 * 1000).toISOString();

  // Strictly <= 10 documents in one batch (2 routes + 2 runs + 2 host RSVPs + 3 run_times + 1 sentinel = 10)
  const route1Id = safeId('route');
  const route2Id = safeId('route');
  const run1Id = safeId('run');
  const run2Id = safeId('run');

  try {
    const batch = writeBatch(db);

    const starterRoutes: Array<{
      id: string;
      title: string;
      distanceKm: number;
      difficulty: RouteDifficulty;
      startLocation: string;
      destination: string;
      notes: string;
    }> = [
      {
        id: route1Id,
        title: 'Riverfront 4th & Pine Coffee Loop',
        distanceKm: 3.2,
        difficulty: 'Tempo',
        startLocation: 'Track House South Gate',
        destination: 'Nocturne Coffee Bar, 4th & Pine',
        notes: 'Well-lit paved river path with one gentle overpass sprint on the return.',
      },
      {
        id: route2Id,
        title: 'Market Street Evening Out-and-Back',
        distanceKm: 4.5,
        difficulty: 'Easy',
        startLocation: 'Riverside Footbridge',
        destination: 'Olive & Oak Market, 315 Market St',
        notes: 'Flat sidewalk loop with wide crossings and bike lane buffer.',
      },
    ];

    for (const rt of starterRoutes) {
      batch.set(doc(db, 'routes', rt.id), {
        creatorId: user.uid,
        creatorName: displayName,
        creatorPhoto: photoURL,
        title: rt.title,
        distanceKm: rt.distanceKm,
        difficulty: rt.difficulty,
        startLocation: rt.startLocation,
        destination: rt.destination,
        notes: rt.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const starterRuns: Array<{
      id: string;
      title: string;
      category: ErrandCategory;
      destination: string;
      meetingPoint: string;
      departureAt: string;
      distanceKm: number;
      maxSpots: number;
      paceMode: PaceMode;
      notes: string;
      hostErrandNote: string;
    }> = [
      {
        id: run1Id,
        title: 'Nocturne Roasters Espresso & Croissant Loop',
        category: 'Coffee & Bakery',
        destination: 'Nocturne Coffee Bar, 4th & Pine',
        meetingPoint: 'Track House South Gate',
        departureAt: plusHours(2),
        distanceKm: 3.2,
        maxSpots: 6,
        paceMode: 'Tempo',
        notes: 'Fast out-and-back before the late pastry counter closes. Bring a small sling pack.',
        hostErrandNote: 'Leading pace · 2x espresso beans',
      },
      {
        id: run2Id,
        title: 'Olive & Oak Night Market Restock',
        category: 'Grocery & Market',
        destination: 'Olive & Oak Market, 315 Market St',
        meetingPoint: 'Riverside Footbridge',
        departureAt: plusHours(5),
        distanceKm: 4.5,
        maxSpots: 8,
        paceMode: 'Easy Jog',
        notes: 'Steady conversational pace with a 5-minute pickup stop. Good for hydration vests.',
        hostErrandNote: 'Picking up citrus + sourdough',
      },
    ];

    for (const r of starterRuns) {
      batch.set(doc(db, 'runs', r.id), {
        creatorId: user.uid,
        creatorName: displayName,
        creatorPhoto: photoURL,
        title: r.title,
        category: r.category,
        destination: r.destination,
        meetingPoint: r.meetingPoint,
        routeId: '',
        routeTitle: '',
        departureAt: r.departureAt,
        distanceKm: r.distanceKm,
        maxSpots: r.maxSpots,
        rsvpCount: 1,
        paceMode: r.paceMode,
        notes: r.notes,
        status: 'upcoming',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'run_rsvps', `${r.id}_${user.uid}`), {
        runId: r.id,
        userId: user.uid,
        displayName,
        photoURL,
        errandNote: r.hostErrandNote,
        joinedAt: serverTimestamp(),
      });
    }

    const starterTimes: Array<{
      title: string;
      category: ErrandCategory;
      durationSeconds: number;
      distanceKm: number;
    }> = [
      {
        title: 'Nocturne Cortado Sprint',
        category: 'Coffee & Bakery',
        durationSeconds: 742,
        distanceKm: 3.1,
      },
      {
        title: 'City Locker Express Drop',
        category: 'Parcel & Mail',
        durationSeconds: 498,
        distanceKm: 2.1,
      },
      {
        title: 'Corner Pharmacy & Electrolytes Dash',
        category: 'Express Dash',
        durationSeconds: 365,
        distanceKm: 1.5,
      },
    ];

    for (const t of starterTimes) {
      const timeId = safeId('pb');
      batch.set(doc(db, 'run_times', timeId), {
        userId: user.uid,
        runnerName: displayName,
        runnerPhoto: photoURL,
        runId: '',
        title: t.title,
        category: t.category,
        durationSeconds: t.durationSeconds,
        distanceKm: t.distanceKm,
        recordedAt: serverTimestamp(),
      });
    }

    batch.set(metaRef, {
      seededBy: user.uid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'club_meta/seeded');
  }
}
