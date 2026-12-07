export const ERRAND_CATEGORIES = [
  'Coffee & Bakery',
  'Grocery & Market',
  'Parcel & Mail',
  'Essentials & Gear',
  'Express Dash',
] as const;

export type ErrandCategory = (typeof ERRAND_CATEGORIES)[number];

export const PACE_MODES = [
  'Easy Jog',
  'Tempo',
  'Sprint',
  'Cargo Bike',
] as const;

export type PaceMode = (typeof PACE_MODES)[number];

export const ROUTE_DIFFICULTIES = [
  'Easy',
  'Moderate',
  'Tempo',
  'Hard',
] as const;

export type RouteDifficulty = (typeof ROUTE_DIFFICULTIES)[number];

export function difficultyToPaceMode(difficulty: RouteDifficulty): PaceMode {
  if (difficulty === 'Easy') return 'Easy Jog';
  if (difficulty === 'Hard') return 'Sprint';
  return 'Tempo';
}

export type RunStatus = 'upcoming' | 'completed' | 'cancelled';

export const VALIDATION_LIMITS = {
  titleMin: 3,
  titleMax: 100,
  timeTitleMin: 2,
  destinationMin: 2,
  destinationMax: 120,
  meetingPointMin: 2,
  meetingPointMax: 120,
  notesMax: 300,
  errandNoteMax: 140,
  displayNameMax: 80,
  photoUrlMax: 500,
  distanceMin: 0.1,
  distanceMax: 100,
  maxSpotsMin: 1,
  maxSpotsMax: 30,
  durationMinSeconds: 10,
  durationMaxSeconds: 86400,
} as const;

export interface ErrandRun {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  title: string;
  category: ErrandCategory;
  destination: string;
  meetingPoint: string;
  routeId: string;
  routeTitle: string;
  departureAt: string;
  distanceKm: number;
  maxSpots: number;
  rsvpCount: number;
  paceMode: PaceMode;
  notes: string;
  status: RunStatus;
  createdAtMs: number;
}

export interface SavedRoute {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  title: string;
  distanceKm: number;
  difficulty: RouteDifficulty;
  startLocation: string;
  destination: string;
  notes: string;
  createdAtMs: number;
}

export interface RunRsvp {
  id: string;
  runId: string;
  userId: string;
  displayName: string;
  photoURL: string;
  errandNote: string;
  joinedAtMs: number;
}

export interface RunTimeLog {
  id: string;
  userId: string;
  runnerName: string;
  runnerPhoto: string;
  runId: string;
  title: string;
  category: ErrandCategory;
  durationSeconds: number;
  distanceKm: number;
  recordedAtMs: number;
}

export interface RunnerPublic {
  uid: string;
  displayName: string;
  photoURL: string;
  preferredPace: PaceMode;
}

export interface LeaderboardEntry {
  userId: string;
  runnerName: string;
  runnerPhoto: string;
  bestTimeSeconds: number;
  bestPaceSecPerKm: number;
  bestCategory: ErrandCategory;
  bestTitle: string;
  bestDistanceKm: number;
  totalRuns: number;
  latestRecordedAtMs: number;
  logs: RunTimeLog[];
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatPace(durationSeconds: number, distanceKm: number): string {
  if (!distanceKm || distanceKm <= 0) return '--:-- /km';
  const secPerKm = Math.round(durationSeconds / distanceKm);
  const mins = Math.floor(secPerKm / 60);
  const secs = secPerKm % 60;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function formatDeparture(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    date.getFullYear() === tomorrow.getFullYear() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getDate() === tomorrow.getDate();

  const timePart = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isToday) return `Tonight · ${timePart}`;
  if (isTomorrow) return `Tomorrow · ${timePart}`;

  const datePart = date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
  return `${datePart} · ${timePart}`;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'NR';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}
