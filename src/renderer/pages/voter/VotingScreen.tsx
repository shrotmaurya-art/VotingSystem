import { useState, useMemo, useEffect, useRef } from 'react';
import { Howl } from 'howler';
import toast from 'react-hot-toast';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';
import { useElection } from '../../../hooks/useElection';
import { useVotingSession } from '../../../hooks/useVotingSession';
import { castVote } from '../../../services/firebase/voting';
import { CLOCK_UPDATE_INTERVAL_MS } from '../../../config/timing';

import HouseHeaderRow from '../../components/voter/HouseHeaderRow';
import CandidateVoteCard from '../../components/voter/CandidateVoteCard';
import ConfirmVoteModal from '../../components/voter/ConfirmVoteModal';
import VoteSuccessOverlay from '../../components/voter/VoteSuccessOverlay';
import HouseVisibilityPanel from '../../components/voter/HouseVisibilityPanel';
import type { Candidate, House } from '../../../types/index';


// Beep sound — preloaded once via Howler.js
const beepSound = new Howl({ src: ['/sounds/beep.mp3'], volume: 0.8 });

export default function VotingScreen() {
  const { election, loading: electionLoading, error: electionError } = useElection();
  const { enabledSessions, isHouseEnabled, getSessionForHouse, loading: sessionLoading } = useVotingSession();
  const { candidates, loading: candidatesLoading, error: candidatesError } = useCandidates();
  const { houses, loading: housesLoading, error: housesError } = useHouses();

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isElectionEnded, setIsElectionEnded] = useState(false);
  const [showHouseSettings, setShowHouseSettings] = useState(false);
  const [visibilityKey, setVisibilityKey] = useState(0);

  // Listen for instant IPC signal when election ends
  useEffect(() => {
    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.on('election-ended', () => {
        setIsElectionEnded(true);
      });
    }

    if (window.electronAPI?.onOpenHouseSettings) {
      window.electronAPI.onOpenHouseSettings(() => {
        setShowHouseSettings(true);
      });
    }
  }, []);

  const handleSettingsSaved = () => {
    setVisibilityKey(k => k + 1)        // Step 1 — first
    setShowHouseSettings(false)          // Step 2 — second
    window.electronAPI?.restoreVoterKiosk() // Step 3 — last
  }

  const visibleHouses = useMemo(() => {
    try {
      const raw = localStorage.getItem('evm-house-visibility')
      if (!raw) return houses
      const parsed = JSON.parse(raw)
      const ids: string[] = parsed.visibleHouseIds ?? []
      if (ids.length === 0) return houses
      const filtered = houses.filter(h => ids.includes(h.id))
      if (filtered.length === 0) return houses
      return filtered
    } catch {
      return houses
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [houses, visibilityKey])



  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // ---------------------------------------------------------------------------
  // Clock Effect
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeString = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
      setCurrentTime(timeString);
    };
    
    updateTime(); // Initial call
    const intervalId = setInterval(updateTime, CLOCK_UPDATE_INTERVAL_MS);
    
    // Proper cleanup to prevent memory leaks
    return () => clearInterval(intervalId);
  }, []);

  // ---------------------------------------------------------------------------
  // IntersectionObserver Effect for sections
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!scrollContainerRef.current) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.1 });

    const sections = scrollContainerRef.current.querySelectorAll('.fade-in-section');
    sections.forEach((section) => observer.observe(section));

    // Proper cleanup of observer
    return () => observer.disconnect();
  }, [visibleHouses, candidates, election]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleVoteClick = (candidate: Candidate) => {
    if (!isHouseEnabled(candidate.houseId) || isElectionEnded) return;
    setSelectedCandidate(candidate);
    setShowConfirmModal(true);
  };

  const handleConfirmVote = async () => {
    if (!election || !selectedCandidate) return;
    const sessionId = getSessionForHouse(selectedCandidate.houseId);
    if (!sessionId) return;

    setIsSubmitting(true);
    try {
      await castVote(sessionId, selectedCandidate.id, election.id);
      
      // Close the modal first
      setShowConfirmModal(false);
      
      // Delay showing the success overlay so the modal unmounts completely
      setTimeout(() => {
        setShowSuccessOverlay(true);
        beepSound.play();
        
        setTimeout(() => {
          setShowSuccessOverlay(false);
          setSelectedCandidate(null);
        }, 4000);
      }, 50);
      
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Vote failed. Please try again.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelVote = () => {
    if (isSubmitting) return; 
    setSelectedCandidate(null);
    setShowConfirmModal(false);
  };



  const scrollToHouse = (houseId: string) => {
    const el = document.getElementById(`house-section-${houseId}`);
    if (el && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: el.offsetTop - scrollContainerRef.current.offsetTop - 20,
        behavior: 'smooth'
      });
    }
  };

  // ---------------------------------------------------------------------------
  // Grouping Logic
  // ---------------------------------------------------------------------------

  const groupedCandidates = useMemo(() => {
    const groups: { house: House; candidates: Candidate[] }[] = [];
    visibleHouses.forEach((house) => {
      const houseCandidates = candidates.filter((c) => c.houseId === house.id);
      if (houseCandidates.length > 0) {
        groups.push({ house, candidates: houseCandidates });
      }
    });
    return groups;
  }, [visibleHouses, candidates, visibilityKey]);

  const loading = candidatesLoading || housesLoading || electionLoading || sessionLoading;

  // ---------------------------------------------------------------------------
  // Render Loading / Error
  // ---------------------------------------------------------------------------
  if (loading) {
    return (
      <div className="h-screen w-screen bg-[var(--color-cream)] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[var(--color-navy)] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (housesError || candidatesError || electionError) {
    return (
      <div className="h-screen w-screen bg-[var(--color-cream)] flex items-center justify-center">
        <div className="text-red-600 text-xl text-center p-8 border border-red-600">
          <p className="font-bold mb-2">Connection Error</p>
          <p className="text-sm">{housesError || candidatesError || electionError}</p>
        </div>
      </div>
    );
  }

  const selectedHouse = selectedCandidate 
    ? visibleHouses.find(h => h.id === selectedCandidate.houseId) 
    : null;

  // ---------------------------------------------------------------------------
  // Main Render
  // ---------------------------------------------------------------------------
  return (
    <div className="h-screen w-screen bg-[var(--color-cream)] overflow-hidden flex flex-col font-sans select-none relative text-[var(--color-navy)]">
      
      {/* ── Top Strip ────────────────────────────────────────── */}
      <div className="h-1 w-full bg-[var(--color-saffron)] shrink-0 z-50"></div>
      
      {/* ── Fixed Header ────────────────────────────────────────── */}
      <header className="flex-shrink-0 w-full px-8 py-4 flex items-center justify-between bg-[var(--color-navy)] z-10 border-b border-[var(--color-border-key)]">
        <div className="flex items-center gap-4">
          <div className="w-4 h-4 bg-[var(--color-saffron)]"></div>
          <div className="flex flex-col">
            <h1 className="text-white text-2xl font-serif font-bold tracking-wide leading-tight">
              {election?.name || 'No Active Election'}
            </h1>
            <span className="text-[var(--color-saffron)] text-[10px] uppercase tracking-[0.2em] font-bold">
              GENERAL ASSEMBLY ELECTION
            </span>
          </div>
        </div>
        <div>
          {isElectionEnded ? (
            <div className="px-5 py-2 bg-transparent border-2 border-red-500 rounded-full flex items-center gap-2 opacity-80">
              <span className="text-red-500 font-bold tracking-wider uppercase text-xs">
                ELECTION ENDED
              </span>
            </div>
          ) : Object.keys(enabledSessions).length > 0 ? (
            <div className="px-5 py-2 bg-transparent border-2 border-[var(--color-india-green)] rounded-full flex items-center gap-2">
              <span className="text-[var(--color-india-green)] font-bold text-sm">✓</span>
              <span className="text-[var(--color-india-green)] font-bold tracking-wider uppercase text-xs">
                VOTING OPEN
              </span>
            </div>
          ) : (
            <div className="px-5 py-2 bg-transparent border-2 border-gray-500 rounded-full flex items-center gap-2 opacity-50">
              <span className="text-gray-400 font-bold tracking-wider uppercase text-xs">
                WAITING FOR ADMIN
              </span>
            </div>
          )}
        </div>
      </header>

      {/* ── Mid Section: Sidebar + Main ───────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Sidebar */}
        <aside className="w-[var(--sidebar-width)] bg-[var(--color-cream)] flex-shrink-0 border-r border-[var(--color-border-key)] flex flex-col pt-6 pb-6">
          <div className="px-6 mb-4">
            <h2 className="text-[var(--color-saffron)] text-[10px] uppercase font-bold tracking-[0.15em]">
              HOUSES
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto px-4 flex flex-col gap-2 custom-scrollbar">
            {groupedCandidates.map(({ house, candidates: houseCands }) => (
              <button
                key={house.id}
                onClick={() => scrollToHouse(house.id)}
                className="group relative w-full bg-white border border-[var(--color-border-key)] p-4 flex flex-col items-start hover:bg-gray-50 transition-colors"
              >
                {/* Hover Growth Bar */}
                <div 
                  className="absolute left-0 top-0 bottom-0 w-1 scale-y-0 group-hover:scale-y-100 transition-transform origin-center duration-200" 
                  style={{ backgroundColor: house.color }} 
                />
                
                <span className="font-bold text-[14px] uppercase text-[var(--color-navy)] mb-1">
                  {house.name}
                </span>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  {houseCands.length} CANDIDATES
                </span>
                {/* Static colored underline */}
                <div 
                  className="h-1 w-8 mt-3" 
                  style={{ backgroundColor: house.color }}
                />
              </button>
            ))}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col bg-[var(--color-cream)] overflow-hidden">
          
          {/* Instruction Bar */}
          <div className="bg-[var(--color-navy)] px-8 py-3 shrink-0 shadow-md z-10 border-b border-[var(--color-border-key)]">
            <p className="text-white text-xs font-bold uppercase tracking-widest text-center">
              PRESS THE GREEN BUTTON NEXT TO YOUR CHOSEN CANDIDATE TO CAST YOUR VOTE
            </p>
          </div>

          {/* Scrollable Candidate List */}
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-8 custom-scrollbar relative">
            <div className="max-w-4xl mx-auto flex flex-col gap-10 pb-20">
              
              {visibleHouses.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 border border-[var(--color-border-key)] bg-white gap-4">
                  <span className="text-4xl">🖥</span>
                  <p className="text-[var(--color-navy)] text-lg font-serif font-bold uppercase tracking-wider">NO HOUSES CONFIGURED</p>
                  <p className="text-gray-500 text-sm">Press Ctrl+Shift+H to configure display settings</p>
                </div>
              ) : groupedCandidates.length === 0 ? (
                <div className="flex items-center justify-center h-64 border border-[var(--color-border-key)] bg-white">
                  <p className="text-gray-500 text-sm font-bold uppercase tracking-wider">No candidates available</p>
                </div>
              ) : (
                <div key={`voter-list-${visibilityKey}`}>
                  {groupedCandidates.map(({ house, candidates: houseCands }, sectionIndex) => (
                    <section 
                      key={house.id} 
                      id={`house-section-${house.id}`}
                      className="flex flex-col fade-in-section"
                    >
                      <HouseHeaderRow house={house} sectionIndex={sectionIndex + 1} isEnabled={isHouseEnabled(house.id)} />
                      
                      <div className="flex flex-col bg-white border-r border-y border-[var(--color-border-key)]">
                        {/* Left color border for the whole section */}
                        <div className="flex flex-col relative w-full border-l-4" style={{ borderColor: house.color }}>
                          {houseCands.map((candidate, candidateIndex) => (
                            <CandidateVoteCard
                              key={candidate.id}
                              candidate={candidate}
                              house={house}
                              isVotingEnabled={isHouseEnabled(house.id) && !isElectionEnded}
                              onVoteClick={handleVoteClick}
                              index={candidateIndex}
                            />
                          ))}
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              )}

            </div>
          </div>
        </main>
      </div>

      {/* ── Fixed Footer ────────────────────────────────────────── */}
      <footer className="h-12 bg-[var(--color-navy)] flex-shrink-0 flex items-center justify-between px-8 z-10">
        <div className="text-[var(--color-saffron)] text-[10px] uppercase font-bold tracking-widest">
          KIOSK ID: K-0001 &nbsp;&middot;&nbsp; STATUS: ONLINE
        </div>
        <div className="text-[var(--color-saffron)] text-[12px] uppercase font-bold tracking-widest font-mono">
          {currentTime}
        </div>
        <div className="text-[var(--color-saffron)] text-[10px] uppercase font-bold tracking-widest">
          ONE VOTER &middot; ONE VOTE
        </div>
      </footer>

      {/* ── Bottom Strip ──────────────────────────────────────── */}
      <div className="h-1 w-full bg-[var(--color-india-green)] shrink-0 z-50"></div>

      {/* ── Modals & Overlays ─────────────────────────────────── */}
      {showConfirmModal && selectedCandidate && selectedHouse && (
        <ConfirmVoteModal
          candidate={selectedCandidate}
          house={selectedHouse}
          isSubmitting={isSubmitting}
          onConfirm={handleConfirmVote}
          onCancel={handleCancelVote}
        />
      )}

      {showSuccessOverlay && (
        <VoteSuccessOverlay />
      )}

      <HouseVisibilityPanel
        houses={houses}
        isOpen={showHouseSettings}
        onSave={handleSettingsSaved}
        onClose={() => {
          setShowHouseSettings(false);
          if (window.electronAPI?.restoreVoterKiosk) {
            window.electronAPI.restoreVoterKiosk();
          }
        }}
      />

      {/* ── Hidden Admin Access Button ────────────────────────── */}
      <button
        onClick={() => {
          if (window.electronAPI?.openAdminWindow) {
            window.electronAPI.openAdminWindow();
          }
        }}
        className="absolute bottom-[60px] right-4 p-2 opacity-20 hover:opacity-100 transition-opacity duration-300 z-50 text-[var(--color-navy)]"
        title="Admin Access"
      >
        <span className="text-xl">🔒</span>
      </button>

    </div>
  );
}
