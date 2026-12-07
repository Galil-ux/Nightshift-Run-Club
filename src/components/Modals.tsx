import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  difficultyToPaceMode,
  ERRAND_CATEGORIES,
  ErrandCategory,
  ErrandRun,
  formatDuration,
  formatPace,
  PACE_MODES,
  PaceMode,
  ROUTE_DIFFICULTIES,
  RouteDifficulty,
  RunTimeLog,
  SavedRoute,
  VALIDATION_LIMITS,
} from '../types/club';
import type { CreateRunInput, LogTimeInput, SaveRouteInput } from '../services/clubService';

function getDefaultLocalDateTime(): string {
  const d = new Date(Date.now() + 2 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface AuthModalProps {
  open: boolean;
  reason: string;
  signingIn: boolean;
  error: string | null;
  onSignIn: () => Promise<void>;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  reason,
  signingIn,
  error,
  onSignIn,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-xl border border-[#242834] bg-[#12141A] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-mono text-[#C8FF00] mb-1">Club Member Access</p>
            <h2 id="auth-modal-title" className="font-display text-3xl font-bold text-[#F4F5F7]">
              Sign in to participate
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#9CA3AF] leading-relaxed mb-6">
          {reason ||
            'Visitors can browse upcoming errand runs and the leaderboard freely. Sign in with Google to post runs, join rosters, and log personal best times.'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#2A1418] border border-[#5B222C] text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={() => void onSignIn()}
          className="w-full py-2.5 px-4 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d8ff4d] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}
        </button>
      </div>
    </div>
  );
};

interface PostRunModalProps {
  open: boolean;
  submitting: boolean;
  routes: SavedRoute[];
  initialRoute: SavedRoute | null;
  onSubmit: (input: CreateRunInput) => Promise<void>;
  onClose: () => void;
}

export const PostRunModal: React.FC<PostRunModalProps> = ({
  open,
  submitting,
  routes,
  initialRoute,
  onSubmit,
  onClose,
}) => {
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ErrandCategory>('Coffee & Bakery');
  const [destination, setDestination] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [departureLocal, setDepartureLocal] = useState(getDefaultLocalDateTime);
  const [distanceKm, setDistanceKm] = useState('2.5');
  const [maxSpots, setMaxSpots] = useState('6');
  const [paceMode, setPaceMode] = useState<PaceMode>('Tempo');
  const [notes, setNotes] = useState('');
  const [hostErrandNote, setHostErrandNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const applySavedRoute = (route: SavedRoute | null) => {
    if (!route) {
      setSelectedRouteId('');
      return;
    }
    setSelectedRouteId(route.id);
    setMeetingPoint(route.startLocation);
    setDistanceKm(String(route.distanceKm));
    setPaceMode(difficultyToPaceMode(route.difficulty));
    if (route.destination) {
      setDestination(route.destination);
    }
    if (!title.trim()) {
      setTitle(route.title);
    }
    if (route.notes && !notes.trim()) {
      setNotes(route.notes);
    }
  };

  useEffect(() => {
    if (open) {
      setDepartureLocal(getDefaultLocalDateTime());
      setError(null);
      if (initialRoute) {
        setSelectedRouteId(initialRoute.id);
        setTitle(initialRoute.title);
        setMeetingPoint(initialRoute.startLocation);
        setDestination(initialRoute.destination || '');
        setDistanceKm(String(initialRoute.distanceKm));
        setPaceMode(difficultyToPaceMode(initialRoute.difficulty));
        setNotes(initialRoute.notes || '');
      } else {
        setSelectedRouteId('');
      }
    }
  }, [open, initialRoute]);

  if (!open) return null;

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDistance = Number(distanceKm);
    const parsedSpots = Number(maxSpots);
    const departureDate = new Date(departureLocal);

    if (title.trim().length < VALIDATION_LIMITS.titleMin) {
      setError('Run title must be at least 3 characters.');
      return;
    }
    if (destination.trim().length < VALIDATION_LIMITS.destinationMin) {
      setError('Please enter an errand destination.');
      return;
    }
    if (meetingPoint.trim().length < VALIDATION_LIMITS.meetingPointMin) {
      setError('Please enter a club meeting point.');
      return;
    }
    if (Number.isNaN(departureDate.getTime())) {
      setError('Please enter a valid departure date and time.');
      return;
    }
    if (!Number.isFinite(parsedDistance) || parsedDistance < 0.1 || parsedDistance > 100) {
      setError('Distance must be between 0.1 and 100 km.');
      return;
    }
    if (!Number.isInteger(parsedSpots) || parsedSpots < 1 || parsedSpots > 30) {
      setError('Max roster spots must be a whole number between 1 and 30.');
      return;
    }

    try {
      await onSubmit({
        title: title.trim(),
        category,
        destination: destination.trim(),
        meetingPoint: meetingPoint.trim(),
        routeId: selectedRoute ? selectedRoute.id : '',
        routeTitle: selectedRoute ? selectedRoute.title : '',
        departureAt: departureDate.toISOString(),
        distanceKm: parsedDistance,
        maxSpots: parsedSpots,
        paceMode,
        notes: notes.trim(),
        hostErrandNote: hostErrandNote.trim() || 'Run Lead',
      });
      setSelectedRouteId('');
      setTitle('');
      setDestination('');
      setMeetingPoint('');
      setNotes('');
      setHostErrandNote('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post run.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-run-title"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#242834] bg-[#12141A] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono text-[#C8FF00] mb-1">Errand Dispatch</p>
            <h2 id="post-run-title" className="font-display text-3xl font-bold text-[#F4F5F7]">
              Post Upcoming Errand Run
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post run modal"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#2A1418] border border-[#5B222C] text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div className="p-3.5 rounded-lg bg-[#0B0C10] border border-[#242834]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="run-library-route" className="block text-xs font-medium text-[#B3BAC6]">
                Route from Library (Optional)
              </label>
              {selectedRoute && (
                <button
                  type="button"
                  onClick={() => applySavedRoute(null)}
                  className="text-[11px] font-mono text-[#C8FF00] hover:underline cursor-pointer"
                >
                  Clear selection
                </button>
              )}
            </div>
            <select
              id="run-library-route"
              value={selectedRouteId}
              onChange={(e) => {
                const picked = routes.find((r) => r.id === e.target.value) ?? null;
                applySavedRoute(picked);
              }}
              className="w-full px-3.5 py-2 rounded-lg bg-[#12141A] border border-[#242834] text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
            >
              <option value="">Custom route (enter details below)</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} · {r.distanceKm.toFixed(1)} km ({r.difficulty}) · Start: {r.startLocation}
                </option>
              ))}
            </select>
            {selectedRoute && (
              <p className="mt-2 text-xs font-mono text-[#9CA3AF]">
                Pre-filled distance, start point, and pace from{' '}
                <span className="text-[#F4F5F7]">{selectedRoute.title}</span>.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="run-title" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Errand Run Title
            </label>
            <input
              id="run-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Late Night Roasters Espresso Loop"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="run-category" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Errand Category
              </label>
              <select
                id="run-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ErrandCategory)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              >
                {ERRAND_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="run-pace" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Pace / Mode
              </label>
              <select
                id="run-pace"
                value={paceMode}
                onChange={(e) => setPaceMode(e.target.value as PaceMode)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              >
                {PACE_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="run-destination" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Errand Destination
              </label>
              <input
                id="run-destination"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.destinationMax}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Nocturne Coffee Bar, 4th St"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>

            <div>
              <label htmlFor="run-meeting" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Meeting Point
              </label>
              <input
                id="run-meeting"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.meetingPointMax}
                value={meetingPoint}
                onChange={(e) => setMeetingPoint(e.target.value)}
                placeholder="South Track Gate"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="run-departure" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Departure
              </label>
              <input
                id="run-departure"
                type="datetime-local"
                required
                value={departureLocal}
                onChange={(e) => setDepartureLocal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-xs font-mono text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
            <div>
              <label htmlFor="run-distance" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Est. Distance (km)
              </label>
              <input
                id="run-distance"
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                required
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
            <div>
              <label htmlFor="run-spots" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Roster Spots
              </label>
              <input
                id="run-spots"
                type="number"
                min="1"
                max="30"
                required
                value={maxSpots}
                onChange={(e) => setMaxSpots(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="run-ask" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Your Errand Ask / Lead Note (Optional)
            </label>
            <input
              id="run-ask"
              type="text"
              maxLength={VALIDATION_LIMITS.errandNoteMax}
              value={hostErrandNote}
              onChange={(e) => setHostErrandNote(e.target.value)}
              placeholder="Picking up whole beans + oat milk"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div>
            <label htmlFor="run-notes" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Route &amp; Gear Notes (Optional)
            </label>
            <textarea
              id="run-notes"
              rows={2}
              maxLength={VALIDATION_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Headlamp recommended along the river path; fast turnaround."
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#242834]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#9CA3AF] hover:text-[#F4F5F7] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold hover:bg-[#d8ff4d] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Publishing...' : 'Publish Errand Run'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface SaveRouteModalProps {
  open: boolean;
  submitting: boolean;
  editingRoute: SavedRoute | null;
  onSubmit: (input: SaveRouteInput, editingRouteId?: string) => Promise<void>;
  onClose: () => void;
}

export const SaveRouteModal: React.FC<SaveRouteModalProps> = ({
  open,
  submitting,
  editingRoute,
  onSubmit,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [distanceKm, setDistanceKm] = useState('3.5');
  const [difficulty, setDifficulty] = useState<RouteDifficulty>('Moderate');
  const [startLocation, setStartLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (editingRoute) {
        setTitle(editingRoute.title);
        setDistanceKm(String(editingRoute.distanceKm));
        setDifficulty(editingRoute.difficulty);
        setStartLocation(editingRoute.startLocation);
        setDestination(editingRoute.destination);
        setNotes(editingRoute.notes);
      } else {
        setTitle('');
        setDistanceKm('3.5');
        setDifficulty('Moderate');
        setStartLocation('');
        setDestination('');
        setNotes('');
      }
    }
  }, [open, editingRoute]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedDistance = Number(distanceKm);

    if (title.trim().length < VALIDATION_LIMITS.titleMin) {
      setError('Route title must be at least 3 characters.');
      return;
    }
    if (startLocation.trim().length < VALIDATION_LIMITS.meetingPointMin) {
      setError('Please enter a start location.');
      return;
    }
    if (!Number.isFinite(parsedDistance) || parsedDistance < 0.1 || parsedDistance > 100) {
      setError('Distance must be between 0.1 and 100 km.');
      return;
    }

    try {
      await onSubmit(
        {
          title: title.trim(),
          distanceKm: parsedDistance,
          difficulty,
          startLocation: startLocation.trim(),
          destination: destination.trim(),
          notes: notes.trim(),
        },
        editingRoute?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save route.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-route-title"
        className="w-full max-w-lg rounded-xl border border-[#242834] bg-[#12141A] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono text-[#C8FF00] mb-1">Route Library</p>
            <h2 id="save-route-title" className="font-display text-3xl font-bold text-[#F4F5F7]">
              {editingRoute ? 'Edit Saved Route' : 'Save Favorite Route'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save route modal"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#2A1418] border border-[#5B222C] text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="route-title" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Route Title
            </label>
            <input
              id="route-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Waterfront Lantern 5K Loop"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="route-distance" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Distance (km)
              </label>
              <input
                id="route-distance"
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                required
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>

            <div>
              <label htmlFor="route-difficulty" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Difficulty
              </label>
              <select
                id="route-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as RouteDifficulty)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              >
                {ROUTE_DIFFICULTIES.map((diff) => (
                  <option key={diff} value={diff}>
                    {diff}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="route-start" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Start Location
            </label>
            <input
              id="route-start"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.meetingPointMax}
              value={startLocation}
              onChange={(e) => setStartLocation(e.target.value)}
              placeholder="Track House South Gate"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div>
            <label htmlFor="route-destination" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Turnaround / Destination (Optional)
            </label>
            <input
              id="route-destination"
              type="text"
              maxLength={VALIDATION_LIMITS.destinationMax}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Nocturne Coffee Bar, 4th & Pine"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div>
            <label htmlFor="route-notes" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Route Notes (Optional)
            </label>
            <textarea
              id="route-notes"
              rows={2}
              maxLength={VALIDATION_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Well-lit bike path, mild incline at km 2."
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#242834]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#9CA3AF] hover:text-[#F4F5F7] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold hover:bg-[#d8ff4d] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingRoute ? 'Update Route' : 'Save Route'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface LogTimeModalProps {
  open: boolean;
  submitting: boolean;
  prefilledRun: ErrandRun | null;
  userLogs: RunTimeLog[];
  onSubmit: (input: LogTimeInput) => Promise<{ isNewPb: boolean }>;
  onClose: () => void;
}

export const LogTimeModal: React.FC<LogTimeModalProps> = ({
  open,
  submitting,
  prefilledRun,
  userLogs,
  onSubmit,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ErrandCategory>('Coffee & Bakery');
  const [minutes, setMinutes] = useState('12');
  const [seconds, setSeconds] = useState('30');
  const [distanceKm, setDistanceKm] = useState('2.5');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (prefilledRun) {
        setTitle(prefilledRun.title);
        setCategory(prefilledRun.category);
        setDistanceKm(String(prefilledRun.distanceKm));
      } else {
        setTitle('');
        setCategory('Coffee & Bakery');
        setDistanceKm('2.5');
      }
    }
  }, [open, prefilledRun]);

  const totalSeconds = useMemo(() => {
    const m = Math.max(0, Number(minutes) || 0);
    const s = Math.max(0, Math.min(59, Number(seconds) || 0));
    return Math.round(m * 60 + s);
  }, [minutes, seconds]);

  const parsedDistance = Number(distanceKm) || 0;

  const currentCategoryPb = useMemo(() => {
    const matching = userLogs.filter((l) => l.category === category);
    if (matching.length === 0) return null;
    return Math.min(...matching.map((l) => l.durationSeconds));
  }, [userLogs, category]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < VALIDATION_LIMITS.timeTitleMin) {
      setError('Errand title must be at least 2 characters.');
      return;
    }
    if (
      totalSeconds < VALIDATION_LIMITS.durationMinSeconds ||
      totalSeconds > VALIDATION_LIMITS.durationMaxSeconds
    ) {
      setError('Duration must be between 10 seconds and 24 hours.');
      return;
    }
    if (!Number.isFinite(parsedDistance) || parsedDistance < 0.1 || parsedDistance > 100) {
      setError('Distance must be between 0.1 and 100 km.');
      return;
    }

    try {
      await onSubmit({
        runId: prefilledRun?.id || '',
        title: title.trim(),
        category,
        durationSeconds: totalSeconds,
        distanceKm: parsedDistance,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save run time.');
    }
  };

  const beatsPb =
    totalSeconds >= VALIDATION_LIMITS.durationMinSeconds &&
    (currentCategoryPb === null || totalSeconds < currentCategoryPb);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-time-title"
        className="w-full max-w-lg rounded-xl border border-[#242834] bg-[#12141A] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono text-[#C8FF00] mb-1">Stopwatch Record</p>
            <h2 id="log-time-title" className="font-display text-3xl font-bold text-[#F4F5F7]">
              Log Errand Completion Time
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log time modal"
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#2A1418] border border-[#5B222C] text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pb-title" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
              Errand Route / Ask
            </label>
            <input
              id="pb-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Corner Bakery Baguette Sprint"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pb-category" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Leaderboard Division
              </label>
              <select
                id="pb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ErrandCategory)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              >
                {ERRAND_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pb-distance" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Distance (km)
              </label>
              <input
                id="pb-distance"
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                required
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pb-minutes" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Minutes
              </label>
              <input
                id="pb-minutes"
                type="number"
                min="0"
                max="1440"
                required
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
            <div>
              <label htmlFor="pb-seconds" className="block text-xs font-medium text-[#B3BAC6] mb-1.5">
                Seconds
              </label>
              <input
                id="pb-seconds"
                type="number"
                min="0"
                max="59"
                required
                value={seconds}
                onChange={(e) => setSeconds(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0B0C10] border border-[#242834] text-sm font-mono tabular-nums text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#0B0C10] border border-[#242834] flex items-center justify-between gap-4 text-xs">
            <div>
              <p className="text-[#9CA3AF] mb-0.5">Calculated Pace</p>
              <p className="font-mono text-base font-semibold text-[#F4F5F7] tabular-nums">
                {formatPace(totalSeconds, parsedDistance)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[#9CA3AF] mb-0.5">
                {currentCategoryPb !== null
                  ? `Current ${category} PB: ${formatDuration(currentCategoryPb)}`
                  : `First entry in ${category}`}
              </p>
              <p className={`font-mono font-medium ${beatsPb ? 'text-[#C8FF00]' : 'text-[#9CA3AF]'}`}>
                {beatsPb ? 'Sets a new personal best' : 'Logs toward club total'}
              </p>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#242834]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#9CA3AF] hover:text-[#F4F5F7] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold hover:bg-[#d8ff4d] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Recording...' : 'Save Run Time'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
