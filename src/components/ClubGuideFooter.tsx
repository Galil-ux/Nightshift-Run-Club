import React from 'react';

export const ClubGuideFooter: React.FC = () => {
  return (
    <>
      <section id="club-guide" className="py-14 border-b border-[#242834]">
        <div className="max-w-[1200px] mx-auto px-6">
          <p className="text-xs font-mono text-[#9CA3AF] mb-2">How It Works</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#F4F5F7] mb-8">
            Club Dispatch &amp; Timing Protocol
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-[#242834] bg-[#12141A]">
              <h3 className="font-display text-xl font-bold text-[#F4F5F7] mb-2">
                01. Post an Errand Run
              </h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Set your destination, meeting gate, estimated distance, and roster capacity. Whether
                it is a coffee pickup or parcel drop, other runners can tag along.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-[#242834] bg-[#12141A]">
              <h3 className="font-display text-xl font-bold text-[#F4F5F7] mb-2">
                02. One-Click Roster RSVP
              </h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Claim an open spot in one click and attach a short ask note so the run lead knows
                what you are carrying or picking up along the route.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-[#242834] bg-[#12141A]">
              <h3 className="font-display text-xl font-bold text-[#F4F5F7] mb-2">
                03. Clock &amp; Track Your PB
              </h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Log your round-trip completion time to climb the category leaderboard. Every entry
                computes split pace automatically and highlights new personal bests.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <span className="font-display text-base font-bold text-[#9CA3AF]">
            Nightshift Run Club
          </span>
          <div className="flex items-center gap-6">
            <a href="#upcoming-runs" className="hover:text-[#F4F5F7] transition-colors">
              Upcoming Runs
            </a>
            <a href="#route-library" className="hover:text-[#F4F5F7] transition-colors">
              Route Library
            </a>
            <a href="#leaderboard" className="hover:text-[#F4F5F7] transition-colors">
              Leaderboard
            </a>
            <a href="#club-guide" className="hover:text-[#F4F5F7] transition-colors">
              Club Guide
            </a>
          </div>
        </div>
      </footer>
    </>
  );
};
