import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { CalendarPlus, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  ROUTE_DIFFICULTIES,
  RouteDifficulty,
  SavedRoute,
} from '../types/club';

interface RouteLibrarySectionProps {
  routes: SavedRoute[];
  user: User | null;
  loading: boolean;
  onOpenSaveRoute: () => void;
  onEditRoute: (route: SavedRoute) => void;
  onDeleteRoute: (route: SavedRoute) => Promise<void>;
  onScheduleWithRoute: (route: SavedRoute) => void;
}

const ROUTE_SPARKLINES: Record<RouteDifficulty, string> = {
  Easy: 'M8 34 C44 34, 80 28, 118 28 C144 28, 162 24, 176 24',
  Moderate: 'M8 36 L44 24 L82 28 L124 14 L176 18',
  Tempo: 'M8 38 L46 22 L88 26 L128 10 L176 12',
  Hard: 'M8 40 L38 14 L74 30 L114 8 L146 22 L176 6',
};

export const RouteLibrarySection: React.FC<RouteLibrarySectionProps> = ({
  routes,
  user,
  loading,
  onOpenSaveRoute,
  onEditRoute,
  onDeleteRoute,
  onScheduleWithRoute,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | RouteDifficulty>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return routes.filter((route) => {
      if (selectedDifficulty !== 'All' && route.difficulty !== selectedDifficulty) return false;
      if (!q) return true;
      return (
        route.title.toLowerCase().includes(q) ||
        route.startLocation.toLowerCase().includes(q) ||
        route.destination.toLowerCase().includes(q) ||
        route.creatorName.toLowerCase().includes(q)
      );
    });
  }, [routes, selectedDifficulty, searchQuery]);

  return (
    <section id="route-library" className="border-b border-[#242834] py-14">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-[#9CA3AF] mb-2">
              Saved Courses &amp; Loops
            </p>
            <h2 className="font-display text-4xl font-bold tracking-tight text-[#F4F5F7]">
              Club Route Library
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenSaveRoute}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#181B23] border border-[#2D3242] text-xs font-semibold text-[#F4F5F7] hover:border-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#C8FF00]" />
            Save Route
          </button>
        </div>

        {/* Difficulty Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#12141A] border border-[#242834] rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedDifficulty('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDifficulty === 'All'
                  ? 'bg-[#222634] text-[#F4F5F7]'
                  : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
              }`}
            >
              All Routes
            </button>
            {ROUTE_DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDifficulty === diff
                    ? 'bg-[#222634] text-[#F4F5F7]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search route title or start..."
              aria-label="Search saved routes"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#12141A] border border-[#242834] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8FF00]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-[#242834] bg-[#12141A] p-6 space-y-4 animate-pulse"
              >
                <div className="h-10 bg-[#181B23] rounded" />
                <div className="h-3 w-36 bg-[#1E222D] rounded" />
                <div className="h-6 w-52 bg-[#1E222D] rounded" />
                <div className="h-9 w-full bg-[#1E222D] rounded" />
              </div>
            ))}
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="rounded-xl border border-[#242834] bg-[#12141A] p-10 text-center">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F7] mb-2">
              {routes.length === 0
                ? 'No saved routes in the library yet'
                : 'No saved routes match this filter'}
            </h3>
            <p className="text-sm text-[#9CA3AF] max-w-md mx-auto mb-6">
              Save your favorite neighborhood loops, distance markers, and start points so organizers
              can select them directly when scheduling an upcoming run.
            </p>
            <button
              type="button"
              onClick={onOpenSaveRoute}
              className="px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d8ff4d] transition-colors cursor-pointer"
            >
              Save First Route
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredRoutes.map((route) => {
              const isCreator = user?.uid === route.creatorId;
              const isDeleting = deletingId === route.id;

              return (
                <article
                  key={route.id}
                  className="rounded-xl border border-[#242834] bg-[#12141A] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-16 px-5 border-b border-[#242834] bg-[#0E1015] flex items-center justify-between">
                      <span className="font-mono text-xs text-[#C8FF00] tabular-nums">
                        {route.distanceKm.toFixed(1)} km · {route.difficulty}
                      </span>
                      <svg
                        viewBox="0 0 184 44"
                        className="w-28 h-8 opacity-85"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d={ROUTE_SPARKLINES[route.difficulty]}
                          stroke="#C8FF00"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="8" cy="36" r="2.5" fill="#9CA3AF" />
                        <circle cx="176" cy="14" r="2.5" fill="#F4F5F7" />
                      </svg>
                    </div>

                    <div className="p-5">
                      <h3 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] mb-2">
                        {route.title}
                      </h3>

                      <div className="flex items-start gap-2 text-xs text-[#B3BAC6] mb-3">
                        <MapPin className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0 mt-0.5" />
                        <span>
                          Start: <strong className="font-medium text-[#F4F5F7]">{route.startLocation}</strong>
                          {route.destination && (
                            <span className="text-[#9CA3AF]"> → {route.destination}</span>
                          )}
                        </span>
                      </div>

                      {route.notes && (
                        <p className="text-xs text-[#9CA3AF] leading-relaxed mb-3">
                          {route.notes}
                        </p>
                      )}

                      <p className="text-[11px] font-mono text-[#6B7280]">
                        Saved by {route.creatorName}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-[#242834] bg-[#0F1116] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onScheduleWithRoute(route)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold hover:bg-[#d8ff4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Schedule Run
                    </button>

                    {isCreator && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditRoute(route)}
                          aria-label={`Edit ${route.title}`}
                          className="p-2 rounded-md text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#1A1D26] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={async () => {
                            setDeletingId(route.id);
                            try {
                              await onDeleteRoute(route);
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          aria-label={`Delete ${route.title}`}
                          className="p-2 rounded-md text-[#9CA3AF] hover:text-[#F87171] hover:bg-[#1A1D26] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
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
