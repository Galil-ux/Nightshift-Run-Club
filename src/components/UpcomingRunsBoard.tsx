import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Link2, MapPin, Plus, Search, Timer, Trash2, Users } from 'lucide-react';
import {
  ERRAND_CATEGORIES,
  ErrandCategory,
  ErrandRun,
  formatDeparture,
  getInitials,
  RunRsvp,
  RunStatus,
} from '../types/club';

interface UpcomingRunsBoardProps {
  runs: ErrandRun[];
  rsvps: RunRsvp[];
  user: User | null;
  loading: boolean;
  isSeeded: boolean;
  busyRunId: string | null;
  seeding: boolean;
  highlightedRunId: string | null;
  onOpenPostRun: () => void;
  onToggleRsvp: (run: ErrandRun, existingRsvp: RunRsvp | undefined, note?: string) => Promise<void>;
  onUpdateRsvpNote: (runId: string, note: string) => Promise<void>;
  onCompleteRun: (run: ErrandRun) => Promise<void>;
  onDeleteRun: (run: ErrandRun) => Promise<void>;
  onLogTimeFromRun: (run: ErrandRun) => void;
  onCopyInvite: (run: ErrandRun) => Promise<void>;
  onSeedStarterData: () => Promise<void>;
}

const CATEGORY_IMAGES: Partial<Record<ErrandCategory, string>> = {
  'Coffee & Bakery': '/src/assets/images/coffee_run_night_1796661591615.jpg',
  'Grocery & Market': '/src/assets/images/market_run_night_1796661593061.jpg',
  'Parcel & Mail': '/src/assets/images/parcel_run_night_1796661593088.jpg',
};

const RunCardVisual: React.FC<{ category: ErrandCategory; title: string }> = ({
  category,
  title,
}) => {
  const [imgError, setImgError] = useState(false);
  const src = CATEGORY_IMAGES[category];

  if (src && !imgError) {
    return (
      <div className="relative h-36 w-full overflow-hidden border-b border-[#242834] bg-[#0D0F14]">
        <img
          src={src}
          alt={`${category} errand scene for ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-[#12141A]/30 to-transparent"
        />
      </div>
    );
  }

  return (
    <div className="relative h-28 w-full overflow-hidden border-b border-[#242834] bg-gradient-to-r from-[#141720] via-[#101219] to-[#181B24] px-6 flex items-center justify-between">
      <span className="font-mono text-xs text-[#9CA3AF] tracking-wide">
        {category}
      </span>
      <svg
        viewBox="0 0 180 48"
        className="w-36 h-10 opacity-80"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 38 L46 28 L88 12 L132 24 L174 8"
          stroke="#C8FF00"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="6" cy="38" r="3" fill="#9CA3AF" />
        <circle cx="88" cy="12" r="3" fill="#C8FF00" />
        <circle cx="174" cy="8" r="3" fill="#F4F5F7" />
      </svg>
    </div>
  );
};

export const UpcomingRunsBoard: React.FC<UpcomingRunsBoardProps> = ({
  runs,
  rsvps,
  user,
  loading,
  isSeeded,
  busyRunId,
  seeding,
  highlightedRunId,
  onOpenPostRun,
  onToggleRsvp,
  onUpdateRsvpNote,
  onCompleteRun,
  onDeleteRun,
  onLogTimeFromRun,
  onCopyInvite,
  onSeedStarterData,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ErrandCategory>('All');
  const [statusFilter, setStatusFilter] = useState<Extract<RunStatus, 'upcoming' | 'completed'>>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [editingNoteRunId, setEditingNoteRunId] = useState<string | null>(null);
  const [copiedRunId, setCopiedRunId] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedRunId || loading || runs.length === 0) return;
    const match = runs.find((r) => r.id === highlightedRunId);
    if (!match) return;
    if (match.status === 'completed' || match.status === 'upcoming') {
      setStatusFilter(match.status);
    }
    setSelectedCategory('All');
    setSearchQuery('');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`run-card-${match.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [highlightedRunId, loading, runs]);

  const rsvpsByRun = useMemo(() => {
    const map = new Map<string, RunRsvp[]>();
    for (const r of rsvps) {
      const list = map.get(r.runId) ?? [];
      list.push(r);
      map.set(r.runId, list);
    }
    return map;
  }, [rsvps]);

  const filteredRuns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return runs
      .filter((run) => {
        if (run.status !== statusFilter) return false;
        if (selectedCategory !== 'All' && run.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          run.title.toLowerCase().includes(q) ||
          run.destination.toLowerCase().includes(q) ||
          run.meetingPoint.toLowerCase().includes(q) ||
          run.creatorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.departureAt.localeCompare(b.departureAt));
  }, [runs, statusFilter, selectedCategory, searchQuery]);

  return (
    <section id="upcoming-runs" className="border-b border-[#242834] py-14">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-[#9CA3AF] mb-2">Errand Dispatch Board</p>
            <h2 className="font-display text-4xl font-bold tracking-tight text-[#F4F5F7]">
              Upcoming Club Runs
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#12141A] border border-[#242834] rounded-lg">
              <button
                type="button"
                onClick={() => setStatusFilter('upcoming')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'upcoming'
                    ? 'bg-[#C8FF00] text-[#090A0D]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                Upcoming
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('completed')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'completed'
                    ? 'bg-[#C8FF00] text-[#090A0D]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                Completed
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenPostRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#181B23] border border-[#2D3242] text-xs font-semibold text-[#F4F5F7] hover:border-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C8FF00]" />
              Post Errand Run
            </button>
          </div>
        </div>

        {/* Category Filter Bar & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#12141A] border border-[#242834] rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#222634] text-[#F4F5F7]'
                  : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
              }`}
            >
              All Errands
            </button>
            {ERRAND_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#222634] text-[#F4F5F7]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search destination or runner..."
              aria-label="Search upcoming errand runs"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#12141A] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-[#242834] bg-[#12141A] overflow-hidden animate-pulse"
              >
                <div className="h-36 bg-[#181B23]" />
                <div className="p-6 space-y-4">
                  <div className="h-3 w-48 bg-[#1E222D] rounded" />
                  <div className="h-6 w-72 bg-[#1E222D] rounded" />
                  <div className="h-4 w-full bg-[#1E222D] rounded" />
                  <div className="h-10 w-32 bg-[#1E222D] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className="rounded-xl border border-[#242834] bg-[#12141A] p-10 text-center">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F7] mb-2">
              {statusFilter === 'upcoming'
                ? 'No upcoming errand runs match this view'
                : 'No completed club runs logged yet'}
            </h3>
            <p className="text-sm text-[#9CA3AF] max-w-md mx-auto mb-6">
              {runs.length === 0
                ? 'Be the first member to post a neighborhood coffee, grocery, or parcel run for tonight.'
                : 'Clear your category filter or post a fresh errand run for the club.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenPostRun}
                className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d8ff4d] transition-colors cursor-pointer"
              >
                Post First Errand Run
              </button>
              {user && !isSeeded && runs.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void onSeedStarterData()}
                  className="px-4 py-2.5 rounded-lg bg-[#181B23] border border-[#2D3242] text-sm font-medium text-[#F4F5F7] hover:border-[#C8FF00] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {seeding ? 'Loading Starter Runs...' : 'Load Starter Club Runs'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredRuns.map((run) => {
              const roster = rsvpsByRun.get(run.id) ?? [];
              const userRsvp = user ? roster.find((r) => r.userId === user.uid) : undefined;
              const isCreator = user?.uid === run.creatorId;
              const isFull = run.rsvpCount >= run.maxSpots;
              const isBusy = busyRunId === run.id;
              const draftNote = noteDrafts[run.id] ?? '';
              const isEditingNote = editingNoteRunId === run.id;
              const isHighlighted = highlightedRunId === run.id;
              const isCopied = copiedRunId === run.id;

              return (
                <article
                  key={run.id}
                  id={`run-card-${run.id}`}
                  className={`rounded-xl border bg-[#12141A] overflow-hidden flex flex-col justify-between transition-colors ${
                    isHighlighted ? 'border-[#C8FF00]' : 'border-[#242834]'
                  }`}
                >
                  <div>
                    <RunCardVisual category={run.category} title={run.title} />

                    <div className="p-6">
                      {/* Zero-Pill Unboxed Metadata */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF] font-mono mb-2.5">
                        <span className="text-[#C8FF00]">{run.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{run.distanceKm.toFixed(1)} km</span>
                        <span aria-hidden="true">·</span>
                        <span>{run.paceMode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDeparture(run.departureAt)}</span>
                        {isHighlighted && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#C8FF00]">Invited Run</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] mb-3">
                        {run.title}
                      </h3>

                      <div className="space-y-1.5 text-sm text-[#B3BAC6] mb-4">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-0.5" />
                          <span>
                            <span className="text-[#F4F5F7] font-medium">{run.destination}</span>
                            <span className="text-[#6B7280]"> · Start at {run.meetingPoint}</span>
                          </span>
                        </div>
                        {run.routeTitle && (
                          <p className="text-xs font-mono text-[#9CA3AF] pl-6">
                            Library Route: <span className="text-[#F4F5F7]">{run.routeTitle}</span>
                          </p>
                        )}
                        {run.notes && (
                          <p className="text-xs text-[#9CA3AF] leading-relaxed pl-6">
                            {run.notes}
                          </p>
                        )}
                      </div>

                      {/* Hairline Divider & Attending Runners Roster */}
                      <div className="pt-4 mt-4 border-t border-[#242834]">
                        <div className="flex items-center justify-between text-xs mb-3">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#F4F5F7]">
                            <Users className="w-3.5 h-3.5 text-[#9CA3AF]" />
                            Attending Runners (
                            <span className="font-mono tabular-nums text-[#C8FF00]">
                              {run.rsvpCount}
                            </span>
                            )
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              isFull ? 'text-[#FBBF24]' : 'text-[#9CA3AF]'
                            }`}
                          >
                            {run.rsvpCount} / {run.maxSpots} attending {isFull ? '· Full' : '· Open'}
                          </span>
                        </div>

                        {roster.length === 0 ? (
                          <p className="text-xs text-[#6B7280] py-1">
                            No attending runners yet.
                          </p>
                        ) : (
                          <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                            {roster.map((member) => (
                              <li
                                key={member.id}
                                className="flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {member.photoURL ? (
                                    <img
                                      src={member.photoURL}
                                      alt={member.displayName}
                                      referrerPolicy="no-referrer"
                                      className="w-6 h-6 rounded-md object-cover shrink-0 border border-[#242834]"
                                    />
                                  ) : (
                                    <span className="w-6 h-6 rounded-md bg-[#1D212D] border border-[#2D3242] text-[10px] font-mono font-semibold text-[#F4F5F7] flex items-center justify-center shrink-0">
                                      {getInitials(member.displayName)}
                                    </span>
                                  )}
                                  <span className="font-medium text-[#F4F5F7] truncate">
                                    {member.displayName}
                                    {member.userId === run.creatorId && (
                                      <span className="text-[#9CA3AF] font-normal"> · Lead</span>
                                    )}
                                  </span>
                                </div>
                                {member.errandNote && (
                                  <span className="text-[#9CA3AF] truncate max-w-[180px] text-right">
                                    {member.errandNote}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="px-6 py-4 border-t border-[#242834] bg-[#0F1116] space-y-3">
                    {run.status === 'upcoming' && !userRsvp && !isFull && (
                      <input
                        type="text"
                        value={draftNote}
                        maxLength={140}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [run.id]: e.target.value }))
                        }
                        placeholder="Optional errand ask note (e.g. 1x oat cortado)"
                        aria-label={`Errand ask note for ${run.title}`}
                        className="w-full px-3 py-1.5 rounded-md bg-[#161922] border border-[#242834] text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
                      />
                    )}

                    {run.status === 'upcoming' && userRsvp && isEditingNote && (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={draftNote}
                          maxLength={140}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [run.id]: e.target.value }))
                          }
                          placeholder="Update your errand ask note..."
                          className="flex-1 px-3 py-1.5 rounded-md bg-[#161922] border border-[#242834] text-xs text-[#F4F5F7] focus:outline-none focus:border-[#C8FF00]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateRsvpNote(run.id, draftNote);
                            setEditingNoteRunId(null);
                          }}
                          className="px-3 py-1.5 rounded-md bg-[#C8FF00] text-[#090A0D] text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {run.status === 'upcoming' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy || (!userRsvp && isFull)}
                            onClick={() => void onToggleRsvp(run, userRsvp, draftNote)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              userRsvp
                                ? 'bg-[#1D2418] border border-[#3E5C21] text-[#C8FF00] hover:bg-[#262F1F]'
                                : 'bg-[#C8FF00] text-[#090A0D] hover:bg-[#d8ff4d]'
                            }`}
                          >
                            {userRsvp ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                {isBusy ? 'Updating...' : 'Joined · Leave'}
                              </>
                            ) : isFull ? (
                              'Roster Full'
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                {isBusy ? 'Joining...' : user ? 'Join Run' : 'Sign In to Join Run'}
                              </>
                            )}
                          </button>

                          {userRsvp && !isEditingNote && (
                            <button
                              type="button"
                              onClick={() => {
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [run.id]: userRsvp.errandNote,
                                }));
                                setEditingNoteRunId(run.id);
                              }}
                              className="px-2.5 py-2 text-xs text-[#9CA3AF] hover:text-[#F4F5F7] cursor-pointer"
                            >
                              {userRsvp.errandNote ? 'Edit Ask' : 'Add Ask'}
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs font-mono text-[#34D399]">Completed Run</span>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await onCopyInvite(run);
                            setCopiedRunId(run.id);
                            window.setTimeout(() => {
                              setCopiedRunId((prev) => (prev === run.id ? null : prev));
                            }, 2000);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isCopied
                              ? 'bg-[#1D2418] border-[#3E5C21] text-[#C8FF00]'
                              : 'bg-[#181B23] border-[#2D3242] text-[#F4F5F7] hover:border-[#C8FF00]'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Copied Link
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3.5 h-3.5 text-[#9CA3AF]" />
                              Copy Invite
                            </>
                          )}
                        </button>

                        {user && (userRsvp || isCreator) && (
                          <button
                            type="button"
                            onClick={() => onLogTimeFromRun(run)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#181B23] border border-[#2D3242] text-xs font-medium text-[#F4F5F7] hover:border-[#C8FF00] transition-colors cursor-pointer"
                          >
                            <Timer className="w-3.5 h-3.5 text-[#C8FF00]" />
                            Log Time
                          </button>
                        )}
                        {isCreator && run.status === 'upcoming' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onCompleteRun(run)}
                            className="px-2.5 py-1.5 text-xs text-[#9CA3AF] hover:text-[#F4F5F7] cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                        {isCreator && run.rsvpCount <= 1 && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onDeleteRun(run)}
                            aria-label={`Delete ${run.title}`}
                            className="p-1.5 text-[#9CA3AF] hover:text-[#F87171] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
