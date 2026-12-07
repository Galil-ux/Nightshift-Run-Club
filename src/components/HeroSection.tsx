import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowDownRight, LogOut, Plus, Timer } from 'lucide-react';
import { formatDuration } from '../types/club';

interface HeroSectionProps {
  user: User | null;
  upcomingCount: number;
  totalRsvps: number;
  fastestPbSeconds: number | null;
  fastestPbCategory: string | null;
  loggedCount: number;
  onPostRun: () => void;
  onLogTime: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  user,
  upcomingCount,
  totalRsvps,
  fastestPbSeconds,
  fastestPbCategory,
  loggedCount,
  onPostRun,
  onLogTime,
  onSignIn,
  onSignOut,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-[#242834]">
      <div className="max-w-[1200px] mx-auto px-6 pt-8 pb-10">
        {/* Hero Split */}
        <div className="relative overflow-hidden rounded-xl border border-[#242834] bg-[#12141A] min-h-[380px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between relative z-10">
            <div>
              <p className="text-xs font-mono text-[#C8FF00] tracking-wide mb-3">
                Nocturnal Errand Dispatch · Live Club Leaderboard
              </p>
              <h1
                className="font-display font-bold text-[#F4F5F7] tracking-tight leading-[0.96] mb-4 max-w-xl"
                style={{ fontSize: 'clamp(2.5rem, 4.5vw, 3.85rem)', textWrap: 'balance' }}
              >
                Night errands, timed on asphalt.
              </h1>
              <p className="text-[15px] text-[#B3BAC6] leading-relaxed max-w-lg mb-8">
                Post upcoming coffee, market, or parcel runs around the neighborhood, claim a spot
                on the roster in one click, and chase category personal bests under the streetlights.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onPostRun}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8FF00] text-[#090A0D] text-sm font-semibold hover:bg-[#d8ff4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8FF00] focus-visible:outline-offset-2"
                >
                  <Plus className="w-4 h-4" />
                  Post Upcoming Run
                </button>
                <button
                  type="button"
                  onClick={onLogTime}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#181B23] border border-[#2D3242] text-[#F4F5F7] text-sm font-medium hover:border-[#4B536A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8FF00] focus-visible:outline-offset-2"
                >
                  <Timer className="w-4 h-4 text-[#C8FF00]" />
                  Log PB Time
                </button>
                <a
                  href="#leaderboard"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#9CA3AF] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Leaderboard
                  <ArrowDownRight className="w-4 h-4" />
                </a>
              </div>

              <div className="pt-2 text-xs text-[#9CA3AF] flex flex-wrap items-center gap-2">
                {user ? (
                  <>
                    <span>
                      Signed in as{' '}
                      <strong className="font-medium text-[#F4F5F7]">
                        {user.displayName || user.email}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-1 text-[#9CA3AF] hover:text-[#F4F5F7] underline underline-offset-2 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <span>Browsing publicly</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="text-[#C8FF00] hover:underline underline-offset-2 font-medium cursor-pointer"
                    >
                      Sign in with Google to RSVP or log runs
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#0D0F14] border-t lg:border-t-0 lg:border-l border-[#242834]">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/nocturnal_runner_hero_1796661592538.jpg"
                alt="Urban runner sprinting along wet city asphalt at night"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#161922] via-[#0D0F14] to-[#090A0D] p-8">
                <svg
                  viewBox="0 0 240 140"
                  className="w-48 h-28 text-[#242834]"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 110 C60 110, 75 35, 130 45 C175 53, 185 20, 228 24"
                    stroke="#C8FF00"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="130" cy="45" r="4" fill="#C8FF00" />
                  <circle cx="228" cy="24" r="4" fill="#F4F5F7" />
                </svg>
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/80 via-[#090A0D]/20 to-transparent lg:bg-gradient-to-r lg:from-[#12141A] lg:via-[#12141A]/35 lg:to-transparent"
            />
          </div>
        </div>

        {/* Full-width 4-column Club Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 border border-[#242834] rounded-xl bg-[#12141A] divide-y lg:divide-y-0 lg:divide-x divide-[#242834] overflow-hidden">
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF] mb-1">Upcoming Errand Runs</p>
            <p className="font-mono text-2xl font-semibold text-[#F4F5F7] tabular-nums">
              {upcomingCount}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#9CA3AF] mb-1">Runners on Active Rosters</p>
            <p className="font-mono text-2xl font-semibold text-[#F4F5F7] tabular-nums">
              {totalRsvps}
            </p>
          </div>
          <div className="p-5 border-t lg:border-t-0 border-[#242834]">
            <p className="text-xs text-[#9CA3AF] mb-1">Fastest Club PB</p>
            <div className="flex items-baseline gap-2.5">
              <p className="font-mono text-2xl font-semibold text-[#C8FF00] tabular-nums">
                {fastestPbSeconds !== null ? formatDuration(fastestPbSeconds) : '--:--'}
              </p>
              {fastestPbCategory && (
                <span className="text-xs text-[#9CA3AF] truncate">{fastestPbCategory}</span>
              )}
            </div>
          </div>
          <div className="p-5 border-t lg:border-t-0 border-[#242834]">
            <p className="text-xs text-[#9CA3AF] mb-1">Logged Timed Errands</p>
            <p className="font-mono text-2xl font-semibold text-[#F4F5F7] tabular-nums">
              {loggedCount}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
