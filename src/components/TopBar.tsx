import React from 'react';

interface TopBarProps {
  isSignedIn: boolean;
  onPrimaryAction: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ isSignedIn, onPrimaryAction }) => {
  return (
    <header className="sticky top-0 z-40 bg-[#090A0D]/90 backdrop-blur-md border-b border-[#242834]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8FF00] focus-visible:outline-offset-4 rounded-sm"
        >
          Nightshift Run Club
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9CA3AF]"
        >
          <a
            href="#upcoming-runs"
            className="hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 decoration-[#C8FF00]"
          >
            Upcoming Runs
          </a>
          <a
            href="#route-library"
            className="hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 decoration-[#C8FF00]"
          >
            Route Library
          </a>
          <a
            href="#leaderboard"
            className="hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 decoration-[#C8FF00]"
          >
            Leaderboard
          </a>
          <a
            href="#club-guide"
            className="hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 decoration-[#C8FF00]"
          >
            Club Guide
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 rounded-lg bg-[#C8FF00] text-[#090A0D] text-xs font-semibold tracking-wide hover:bg-[#d8ff4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8FF00] focus-visible:outline-offset-2"
          >
            {isSignedIn ? 'Post Run' : 'Sign In'}
          </button>
        </div>
      </div>
    </header>
  );
};
