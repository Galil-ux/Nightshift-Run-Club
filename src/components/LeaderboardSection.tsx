import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowUpDown, ChevronRight, Search, Timer, Trash2, X } from 'lucide-react';
import {
  ERRAND_CATEGORIES,
  ErrandCategory,
  formatDuration,
  formatPace,
  getInitials,
  LeaderboardEntry,
  RunTimeLog,
} from '../types/club';

interface LeaderboardSectionProps {
  runTimes: RunTimeLog[];
  user: User | null;
  loading: boolean;
  onOpenLogTime: () => void;
  onDeleteRunTime: (timeId: string) => Promise<void>;
}

type SortKey = 'bestTime' | 'bestPace' | 'totalRuns' | 'latest';

export const LeaderboardSection: React.FC<LeaderboardSectionProps> = ({
  runTimes,
  user,
  loading,
  onOpenLogTime,
  onDeleteRunTime,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ErrandCategory>('All');
  const [sortBy, setSortBy] = useState<SortKey>('bestTime');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRunnerId, setSelectedRunnerId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const entries = useMemo(() => {
    const relevantLogs =
      selectedCategory === 'All'
        ? runTimes
        : runTimes.filter((t) => t.category === selectedCategory);

    const byUser = new Map<string, RunTimeLog[]>();
    for (const log of relevantLogs) {
      const list = byUser.get(log.userId) ?? [];
      list.push(log);
      byUser.set(log.userId, list);
    }

    const aggregated: LeaderboardEntry[] = [];
    for (const [userId, logs] of byUser.entries()) {
      const sortedByTime = [...logs].sort((a, b) => a.durationSeconds - b.durationSeconds);
      const fastest = sortedByTime[0];
      const sortedByPace = [...logs].sort(
        (a, b) => a.durationSeconds / a.distanceKm - b.durationSeconds / b.distanceKm
      );
      const fastestPaceLog = sortedByPace[0];
      const latestMs = Math.max(...logs.map((l) => l.recordedAtMs));

      aggregated.push({
        userId,
        runnerName: fastest.runnerName,
        runnerPhoto: fastest.runnerPhoto,
        bestTimeSeconds: fastest.durationSeconds,
        bestPaceSecPerKm: fastestPaceLog.durationSeconds / fastestPaceLog.distanceKm,
        bestCategory: fastest.category,
        bestTitle: fastest.title,
        bestDistanceKm: fastest.distanceKm,
        totalRuns: logs.length,
        latestRecordedAtMs: latestMs,
        logs: sortedByTime,
      });
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? aggregated.filter(
          (entry) =>
            entry.runnerName.toLowerCase().includes(q) ||
            entry.bestTitle.toLowerCase().includes(q) ||
            entry.bestCategory.toLowerCase().includes(q)
        )
      : aggregated;

    return filtered.sort((a, b) => {
      if (sortBy === 'bestTime') return a.bestTimeSeconds - b.bestTimeSeconds;
      if (sortBy === 'bestPace') return a.bestPaceSecPerKm - b.bestPaceSecPerKm;
      if (sortBy === 'totalRuns') return b.totalRuns - a.totalRuns || a.bestTimeSeconds - b.bestTimeSeconds;
      return b.latestRecordedAtMs - a.latestRecordedAtMs;
    });
  }, [runTimes, selectedCategory, searchQuery, sortBy]);

  const selectedRunnerDetail = useMemo(() => {
    if (!selectedRunnerId) return null;
    const allUserLogs = runTimes
      .filter((t) => t.userId === selectedRunnerId)
      .sort((a, b) => b.recordedAtMs - a.recordedAtMs);

    if (allUserLogs.length === 0) return null;

    const categoryPbs = ERRAND_CATEGORIES.map((cat) => {
      const catLogs = allUserLogs.filter((l) => l.category === cat);
      if (catLogs.length === 0) return { category: cat, pb: null as RunTimeLog | null };
      const best = [...catLogs].sort((a, b) => a.durationSeconds - b.durationSeconds)[0];
      return { category: cat, pb: best };
    });

    return {
      userId: selectedRunnerId,
      runnerName: allUserLogs[0].runnerName,
      runnerPhoto: allUserLogs[0].runnerPhoto,
      categoryPbs,
      allLogs: allUserLogs,
    };
  }, [runTimes, selectedRunnerId]);

  return (
    <section id="leaderboard" className="border-b border-[#242834] py-14">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-[#9CA3AF] mb-2">
              Category Personal Bests
            </p>
            <h2 className="font-display text-4xl font-bold tracking-tight text-[#F4F5F7]">
              Interactive PB Leaderboard
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenLogTime}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold hover:bg-[#d8ff4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5" />
            Log Personal Best
          </button>
        </div>

        {/* Category Tabs + Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#12141A] border border-[#242834] rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#C8FF00] text-[#090A0D]'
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
                    ? 'bg-[#C8FF00] text-[#090A0D]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter runner or route..."
                aria-label="Filter leaderboard by runner or errand"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#12141A] border border-[#242834] text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#12141A] border border-[#242834] rounded-lg">
              {(
                [
                  { id: 'bestTime', label: 'Fastest PB' },
                  { id: 'bestPace', label: 'Pace' },
                  { id: 'totalRuns', label: 'Most Runs' },
                  { id: 'latest', label: 'Recent' },
                ] as Array<{ id: SortKey; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortBy === opt.id
                      ? 'bg-[#222634] text-[#F4F5F7]'
                      : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                  }`}
                >
                  {sortBy === opt.id && <ArrowUpDown className="w-3 h-3 text-[#C8FF00]" />}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="rounded-xl border border-[#242834] bg-[#12141A] overflow-hidden">
          {loading ? (
            <div className="divide-y divide-[#242834]">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="px-6 py-4 flex items-center justify-between animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="h-5 w-8 bg-[#1E222D] rounded" />
                    <div className="h-8 w-8 bg-[#1E222D] rounded-md" />
                    <div className="h-4 w-44 bg-[#1E222D] rounded" />
                  </div>
                  <div className="h-4 w-24 bg-[#1E222D] rounded" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-10 text-center">
              <h3 className="font-display text-2xl font-bold text-[#F4F5F7] mb-2">
                No personal best times recorded in this division yet
              </h3>
              <p className="text-sm text-[#9CA3AF] max-w-md mx-auto mb-6">
                Clock your latest coffee, grocery, or parcel errand run to claim the top slot on
                the club board.
              </p>
              <button
                type="button"
                onClick={onOpenLogTime}
                className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d8ff4d] transition-colors cursor-pointer"
              >
                Log First Time
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#242834] text-xs font-mono text-[#9CA3AF]">
                    <th className="py-3.5 pl-6 pr-3 font-medium w-16">Rank</th>
                    <th className="py-3.5 px-3 font-medium">Runner</th>
                    <th className="py-3.5 px-3 font-medium">Personal Best Errand</th>
                    <th className="py-3.5 px-3 font-medium text-right">PB Time</th>
                    <th className="py-3.5 px-3 font-medium text-right">Pace</th>
                    <th className="py-3.5 px-3 font-medium text-right">Distance</th>
                    <th className="py-3.5 pl-3 pr-6 font-medium text-right">Runs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242834]">
                  {entries.map((entry, idx) => {
                    const rank = String(idx + 1).padStart(2, '0');
                    const isLeader = idx === 0;
                    const isSelf = user?.uid === entry.userId;

                    return (
                      <tr
                        key={entry.userId}
                        onClick={() => setSelectedRunnerId(entry.userId)}
                        className="hover:bg-[#171A23] transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 pl-6 pr-3">
                          <span
                            className={`font-display text-xl font-bold tabular-nums ${
                              isLeader ? 'text-[#C8FF00]' : 'text-[#9CA3AF]'
                            }`}
                          >
                            {rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            {entry.runnerPhoto ? (
                              <img
                                src={entry.runnerPhoto}
                                alt={entry.runnerName}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-md object-cover border border-[#242834] shrink-0"
                              />
                            ) : (
                              <span className="w-8 h-8 rounded-md bg-[#1D212D] border border-[#2D3242] text-xs font-mono font-semibold text-[#F4F5F7] flex items-center justify-center shrink-0">
                                {getInitials(entry.runnerName)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#F4F5F7] truncate flex items-center gap-2">
                                <span>{entry.runnerName}</span>
                                {isSelf && (
                                  <span className="text-[11px] font-mono font-normal text-[#C8FF00]">
                                    You
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-sm text-[#F4F5F7] truncate max-w-[280px]">
                            {entry.bestTitle}
                          </div>
                          <div className="text-xs text-[#9CA3AF] font-mono">
                            {entry.bestCategory}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              isLeader ? 'text-[#C8FF00]' : 'text-[#F4F5F7]'
                            }`}
                          >
                            {formatDuration(entry.bestTimeSeconds)}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          {formatPace(entry.bestTimeSeconds, entry.bestDistanceKm)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          {entry.bestDistanceKm.toFixed(1)} km
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right">
                          <div className="inline-flex items-center gap-2 font-mono text-xs text-[#F4F5F7] tabular-nums">
                            <span>{entry.totalRuns}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-[#6B7280] group-hover:text-[#F4F5F7] transition-colors" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Runner PB Breakdown Drawer */}
      {selectedRunnerDetail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => setSelectedRunnerId(null)}
        >
          <aside
            aria-label={`${selectedRunnerDetail.runnerName} personal best breakdown`}
            className="w-full max-w-md bg-[#12141A] border-l border-[#242834] h-full overflow-y-auto p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#242834]">
                <div className="flex items-center gap-3">
                  {selectedRunnerDetail.runnerPhoto ? (
                    <img
                      src={selectedRunnerDetail.runnerPhoto}
                      alt={selectedRunnerDetail.runnerName}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-cover border border-[#242834]"
                    />
                  ) : (
                    <span className="w-11 h-11 rounded-lg bg-[#1D212D] border border-[#2D3242] text-sm font-mono font-semibold flex items-center justify-center">
                      {getInitials(selectedRunnerDetail.runnerName)}
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-mono text-[#9CA3AF]">Runner Profile</p>
                    <h3 className="font-display text-2xl font-bold text-[#F4F5F7]">
                      {selectedRunnerDetail.runnerName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRunnerId(null)}
                  aria-label="Close runner profile"
                  className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6">
                <h4 className="text-xs font-mono text-[#9CA3AF] mb-3">
                  Category Personal Bests
                </h4>
                <div className="divide-y divide-[#242834] border border-[#242834] rounded-lg bg-[#0E1015]">
                  {selectedRunnerDetail.categoryPbs.map(({ category, pb }) => (
                    <div
                      key={category}
                      className="px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <span className="text-xs font-medium text-[#F4F5F7]">{category}</span>
                      {pb ? (
                        <div className="text-right">
                          <span className="font-mono text-sm font-semibold text-[#C8FF00] tabular-nums">
                            {formatDuration(pb.durationSeconds)}
                          </span>
                          <span className="text-xs font-mono text-[#9CA3AF] ml-2 tabular-nums">
                            {pb.distanceKm.toFixed(1)} km
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-[#6B7280]">--:--</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-xs font-mono text-[#9CA3AF] mb-3">
                  Logged Errand History ({selectedRunnerDetail.allLogs.length})
                </h4>
                <ul className="divide-y divide-[#242834] border border-[#242834] rounded-lg bg-[#0E1015]">
                  {selectedRunnerDetail.allLogs.map((log) => (
                    <li
                      key={log.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F5F7] truncate">{log.title}</p>
                        <p className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                          {log.category} · {log.distanceKm.toFixed(1)} km ·{' '}
                          {formatPace(log.durationSeconds, log.distanceKm)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#F4F5F7] tabular-nums">
                          {formatDuration(log.durationSeconds)}
                        </span>
                        {user?.uid === log.userId && (
                          <button
                            type="button"
                            disabled={deletingId === log.id}
                            aria-label={`Delete ${log.title}`}
                            onClick={async () => {
                              setDeletingId(log.id);
                              try {
                                await onDeleteRunTime(log.id);
                              } finally {
                                setDeletingId(null);
                              }
                            }}
                            className="p-1.5 text-[#6B7280] hover:text-[#F87171] cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};
