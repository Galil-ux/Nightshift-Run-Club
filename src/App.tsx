import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import {
  createErrandRun,
  CreateRunInput,
  createSavedRoute,
  deleteErrandRun,
  deleteRunTime,
  deleteSavedRoute,
  fetchClubData,
  logRunTime,
  LogTimeInput,
  SaveRouteInput,
  seedStarterClubData,
  syncSignedInUser,
  toggleRunRsvp,
  updateRsvpErrandNote,
  updateRunStatus,
  updateSavedRoute,
} from './services/clubService';
import type { ErrandRun, RunRsvp, RunTimeLog, SavedRoute } from './types/club';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { UpcomingRunsBoard } from './components/UpcomingRunsBoard';
import { RouteLibrarySection } from './components/RouteLibrarySection';
import { LeaderboardSection } from './components/LeaderboardSection';
import { AuthModal, LogTimeModal, PostRunModal, SaveRouteModal } from './components/Modals';
import { ClubGuideFooter } from './components/ClubGuideFooter';

function ClubApp() {
  const [user, setUser] = useState<User | null>(null);
  const [runs, setRuns] = useState<ErrandRun[]>([]);
  const [rsvps, setRsvps] = useState<RunRsvp[]>([]);
  const [runTimes, setRunTimes] = useState<RunTimeLog[]>([]);
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [isSeeded, setIsSeeded] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [postRunOpen, setPostRunOpen] = useState(false);
  const [initialRouteForRun, setInitialRouteForRun] = useState<SavedRoute | null>(null);
  const [submittingRun, setSubmittingRun] = useState(false);

  const [saveRouteOpen, setSaveRouteOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<SavedRoute | null>(null);
  const [submittingRoute, setSubmittingRoute] = useState(false);

  const [logTimeOpen, setLogTimeOpen] = useState(false);
  const [prefilledRun, setPrefilledRun] = useState<ErrandRun | null>(null);
  const [submittingTime, setSubmittingTime] = useState(false);

  const [busyRunId, setBusyRunId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [highlightedRunId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('run');
  });
  const pendingActionRef = useRef<((signedInUser: User) => void) | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setBannerMessage({ text, tone });
    window.setTimeout(() => {
      setBannerMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const refreshData = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchClubData();
      setRuns(data.runs);
      setRsvps(data.rsvps);
      setRunTimes(data.runTimes);
      setRoutes(data.routes);
      setIsSeeded(data.isSeeded);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load club data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        void syncSignedInUser(nextUser).catch((err) => {
          console.error('Failed to sync signed-in user:', err);
        });
      }
    });
    return unsub;
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncSignedInUser(cred.user);
      setAuthModalOpen(false);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        pending(cred.user);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    pendingActionRef.current = null;
    await signOut(auth);
    showToast('Signed out');
  };

  const requireAuthThen = (reason: string, action: (signedInUser: User) => void) => {
    if (user) {
      action(user);
      return;
    }
    pendingActionRef.current = action;
    setAuthReason(reason);
    setAuthError(null);
    setAuthModalOpen(true);
  };

  const handleCreateRun = async (input: CreateRunInput) => {
    if (!user) return;
    setSubmittingRun(true);
    try {
      await createErrandRun(user, input);
      await refreshData();
      showToast(`Posted "${input.title}"`);
    } finally {
      setSubmittingRun(false);
    }
  };

  const handleSaveRoute = async (input: SaveRouteInput, editingRouteId?: string) => {
    if (!user) return;
    setSubmittingRoute(true);
    try {
      if (editingRouteId) {
        await updateSavedRoute(editingRouteId, input);
        showToast(`Updated route "${input.title}"`);
      } else {
        await createSavedRoute(user, input);
        showToast(`Saved route "${input.title}" to library`);
      }
      await refreshData();
    } finally {
      setSubmittingRoute(false);
    }
  };

  const handleDeleteRoute = async (route: SavedRoute) => {
    try {
      await deleteSavedRoute(route.id);
      await refreshData();
      showToast(`Removed route "${route.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete route.', 'error');
    }
  };

  const executeRsvpToggle = async (
    activeUser: User,
    run: ErrandRun,
    existingRsvp: RunRsvp | undefined,
    note?: string
  ) => {
    setBusyRunId(run.id);
    try {
      const result = await toggleRunRsvp(activeUser, run, existingRsvp, note);
      await refreshData();
      showToast(result === 'joined' ? `Joined "${run.title}"` : `Left "${run.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update RSVP.', 'error');
    } finally {
      setBusyRunId(null);
    }
  };

  const handleToggleRsvp = async (
    run: ErrandRun,
    existingRsvp: RunRsvp | undefined,
    note?: string
  ) => {
    if (!user) {
      requireAuthThen(`Sign in with Google to join "${run.title}".`, (signedInUser) => {
        const latestRsvp = rsvps.find(
          (r) => r.runId === run.id && r.userId === signedInUser.uid
        );
        if (!latestRsvp) {
          void executeRsvpToggle(signedInUser, run, undefined, note);
        }
      });
      return;
    }
    await executeRsvpToggle(user, run, existingRsvp, note);
  };

  const handleCopyInvite = async (run: ErrandRun) => {
    const inviteUrl = `${window.location.origin}${window.location.pathname}?run=${encodeURIComponent(run.id)}#upcoming-runs`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = inviteUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      showToast(`Copied invite link for "${run.title}"`);
    } catch {
      showToast('Unable to access clipboard automatically.', 'error');
    }
  };

  const handleUpdateRsvpNote = async (runId: string, note: string) => {
    if (!user) return;
    setBusyRunId(runId);
    try {
      await updateRsvpErrandNote(user, runId, note);
      await refreshData();
      showToast('Updated errand ask note');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update note.', 'error');
    } finally {
      setBusyRunId(null);
    }
  };

  const handleCompleteRun = async (run: ErrandRun) => {
    if (!user) return;
    setBusyRunId(run.id);
    try {
      await updateRunStatus(run.id, 'completed');
      await refreshData();
      showToast(`Marked "${run.title}" completed`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not complete run.', 'error');
    } finally {
      setBusyRunId(null);
    }
  };

  const handleDeleteRun = async (run: ErrandRun) => {
    if (!user) return;
    setBusyRunId(run.id);
    try {
      await deleteErrandRun(user, run);
      await refreshData();
      showToast(`Removed "${run.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete run.', 'error');
    } finally {
      setBusyRunId(null);
    }
  };

  const userLogs = useMemo(
    () => (user ? runTimes.filter((t) => t.userId === user.uid) : []),
    [runTimes, user]
  );

  const handleLogTime = async (input: LogTimeInput) => {
    if (!user) return { isNewPb: false };
    setSubmittingTime(true);
    try {
      const prevCatLogs = userLogs.filter((l) => l.category === input.category);
      const prevBest =
        prevCatLogs.length > 0 ? Math.min(...prevCatLogs.map((l) => l.durationSeconds)) : null;
      const isNewPb = prevBest === null || input.durationSeconds < prevBest;

      await logRunTime(user, input);
      await refreshData();
      showToast(
        isNewPb
          ? `New ${input.category} personal best recorded!`
          : `Logged "${input.title}" to the club board`
      );
      return { isNewPb };
    } finally {
      setSubmittingTime(false);
    }
  };

  const handleDeleteRunTime = async (timeId: string) => {
    try {
      await deleteRunTime(timeId);
      await refreshData();
      showToast('Removed time log');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove time log.', 'error');
    }
  };

  const handleSeedStarterData = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedStarterClubData(user);
      await refreshData();
      showToast('Starter club runs and personal bests loaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load starter runs.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const upcomingRuns = useMemo(() => runs.filter((r) => r.status === 'upcoming'), [runs]);
  const totalActiveRsvps = useMemo(
    () => upcomingRuns.reduce((sum, r) => sum + r.rsvpCount, 0),
    [upcomingRuns]
  );

  const fastestClubPb = useMemo(() => {
    if (runTimes.length === 0) return null;
    return [...runTimes].sort((a, b) => a.durationSeconds - b.durationSeconds)[0];
  }, [runTimes]);

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F4F5F7]">
      <TopBar
        isSignedIn={Boolean(user)}
        onPrimaryAction={() =>
          user
            ? (() => {
                setInitialRouteForRun(null);
                setPostRunOpen(true);
              })()
            : requireAuthThen('Sign in with Google to post runs, join rosters, and log times.', () => {
                setInitialRouteForRun(null);
                setPostRunOpen(true);
              })
        }
      />

      {bannerMessage && (
        <div className="max-w-[1200px] mx-auto px-6 pt-4">
          <div
            role="status"
            className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-4 ${
              bannerMessage.tone === 'error'
                ? 'bg-[#2A1418] border-[#5B222C] text-[#FCA5A5]'
                : 'bg-[#172112] border-[#334D1E] text-[#D9F99D]'
            }`}
          >
            <span>{bannerMessage.text}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="underline underline-offset-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {loadError && (
        <div className="max-w-[1200px] mx-auto px-6 pt-4">
          <div className="px-4 py-3 rounded-lg border border-[#5B222C] bg-[#2A1418] text-xs text-[#FCA5A5] flex items-center justify-between gap-4">
            <span>Failed to load club feed: {loadError}</span>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="px-3 py-1 rounded bg-[#F87171] text-[#090A0D] font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <main>
        <HeroSection
          user={user}
          upcomingCount={upcomingRuns.length}
          totalRsvps={totalActiveRsvps}
          fastestPbSeconds={fastestClubPb ? fastestClubPb.durationSeconds : null}
          fastestPbCategory={fastestClubPb ? fastestClubPb.category : null}
          loggedCount={runTimes.length}
          onPostRun={() =>
            requireAuthThen('Sign in with Google to post an upcoming errand run.', () => {
              setInitialRouteForRun(null);
              setPostRunOpen(true);
            })
          }
          onLogTime={() =>
            requireAuthThen('Sign in with Google to log a personal best run time.', () => {
              setPrefilledRun(null);
              setLogTimeOpen(true);
            })
          }
          onSignIn={() => {
            setAuthReason('Sign in with Google to post runs, RSVP, and log personal best times.');
            setAuthError(null);
            setAuthModalOpen(true);
          }}
          onSignOut={() => void handleSignOut()}
        />

        <UpcomingRunsBoard
          runs={runs}
          rsvps={rsvps}
          user={user}
          loading={loading}
          isSeeded={isSeeded}
          busyRunId={busyRunId}
          seeding={seeding}
          highlightedRunId={highlightedRunId}
          onOpenPostRun={() =>
            requireAuthThen('Sign in with Google to post an upcoming errand run.', () => {
              setInitialRouteForRun(null);
              setPostRunOpen(true);
            })
          }
          onToggleRsvp={handleToggleRsvp}
          onUpdateRsvpNote={handleUpdateRsvpNote}
          onCompleteRun={handleCompleteRun}
          onDeleteRun={handleDeleteRun}
          onLogTimeFromRun={(run) =>
            requireAuthThen('Sign in with Google to record your completion time.', () => {
              setPrefilledRun(run);
              setLogTimeOpen(true);
            })
          }
          onCopyInvite={handleCopyInvite}
          onSeedStarterData={handleSeedStarterData}
        />

        <RouteLibrarySection
          routes={routes}
          user={user}
          loading={loading}
          onOpenSaveRoute={() =>
            requireAuthThen('Sign in with Google to save a favorite running route.', () => {
              setEditingRoute(null);
              setSaveRouteOpen(true);
            })
          }
          onEditRoute={(route) =>
            requireAuthThen('Sign in with Google to edit your saved route.', () => {
              setEditingRoute(route);
              setSaveRouteOpen(true);
            })
          }
          onDeleteRoute={handleDeleteRoute}
          onScheduleWithRoute={(route) =>
            requireAuthThen('Sign in with Google to schedule a run using this route.', () => {
              setInitialRouteForRun(route);
              setPostRunOpen(true);
            })
          }
        />

        <LeaderboardSection
          runTimes={runTimes}
          user={user}
          loading={loading}
          onOpenLogTime={() =>
            requireAuthThen('Sign in with Google to log a personal best run time.', () => {
              setPrefilledRun(null);
              setLogTimeOpen(true);
            })
          }
          onDeleteRunTime={handleDeleteRunTime}
        />

        <ClubGuideFooter />
      </main>

      <AuthModal
        open={authModalOpen}
        reason={authReason}
        signingIn={signingIn}
        error={authError}
        onSignIn={handleSignIn}
        onClose={() => setAuthModalOpen(false)}
      />

      <PostRunModal
        open={postRunOpen}
        submitting={submittingRun}
        routes={routes}
        initialRoute={initialRouteForRun}
        onSubmit={handleCreateRun}
        onClose={() => {
          setPostRunOpen(false);
          setInitialRouteForRun(null);
        }}
      />

      <SaveRouteModal
        open={saveRouteOpen}
        submitting={submittingRoute}
        editingRoute={editingRoute}
        onSubmit={handleSaveRoute}
        onClose={() => {
          setSaveRouteOpen(false);
          setEditingRoute(null);
        }}
      />

      <LogTimeModal
        open={logTimeOpen}
        submitting={submittingTime}
        prefilledRun={prefilledRun}
        userLogs={userLogs}
        onSubmit={handleLogTime}
        onClose={() => setLogTimeOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClubApp />
      <Analytics />
    </ErrorBoundary>
  );
}
