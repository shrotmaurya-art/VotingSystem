import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useElection } from '../../../hooks/useElection';
import { useVotingSession } from '../../../hooks/useVotingSession';
import { useHouses } from '../../../hooks/useHouses';
import { useCandidates } from '../../../hooks/useCandidates';
import { subscribeToRecentSessions, enableNewSession, closeHouseSession } from '../../../services/firebase/voting';
import {
  startElection,
  pauseElection,
  resumeElection,
  endElection,
  resetElection
} from '../../../services/firebase/elections';

export default function ElectionControl() {
  const { election, loading: electionLoading } = useElection();
  const { isHouseEnabled } = useVotingSession();
  const { houses } = useHouses();
  const { candidates } = useCandidates();

  const [electionNameInput, setElectionNameInput] = useState('');
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [processingHouseId, setProcessingHouseId] = useState<string | null>(null);

  useEffect(() => {
    if (!election?.id) return;
    const unsubscribe = subscribeToRecentSessions(election.id, setRecentSessions);
    return () => unsubscribe();
  }, [election?.id]);

  if (electionLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#FF6200] border-t-transparent animate-spin" />
      </div>
    );
  }

  const status = election?.status || 'IDLE';

  const handleStart = async () => {
    if (!electionNameInput.trim()) return;
    setIsProcessing(true);
    try {
      await startElection(electionNameInput.trim());
      toast.success('Election started');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePause = async () => {
    setIsProcessing(true);
    try {
      await pauseElection();
      toast.success('Election paused');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResume = async () => {
    setIsProcessing(true);
    try {
      await resumeElection();
      toast.success('Election resumed');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEnd = async () => {
    setIsProcessing(true);
    try {
      await endElection();
      window.electron.ipcRenderer.send('election-ended');
      toast.success('Election ended');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = async () => {
    setIsProcessing(true);
    try {
      await resetElection();
      setShowResetConfirm(false);
      setElectionNameInput(''); // Clear input for next election
      toast.success('Election data reset completely');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEnableHouse = async (houseId: string) => {
    if (!election?.id) return;
    setProcessingHouseId(houseId);
    try {
      await enableNewSession(election.id, houseId);
      toast.success('House voting enabled');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setProcessingHouseId(null);
    }
  };

  const handleCloseHouse = async (houseId: string) => {
    setProcessingHouseId(houseId);
    try {
      await closeHouseSession(houseId);
      toast.success('House voting closed');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setProcessingHouseId(null);
    }
  };

  // Status Badge Rendering
  const renderStatusBadge = () => {
    let bg = 'bg-[#6B7280]';
    if (status === 'ACTIVE') bg = 'bg-[#138808]';
    if (status === 'PAUSED') bg = 'bg-[#D97706]';
    if (status === 'ENDED') bg = 'bg-[#1A1A2E]';

    return (
      <div className={`flex items-center gap-2 px-6 py-3 ${bg} text-white`}>
        {status === 'ACTIVE' && <div className="w-3 h-3 bg-white rounded-full animate-pulse" />}
        <span className="font-serif text-xl font-bold tracking-widest">{status}</span>
      </div>
    );
  };

  // Find last used session for timestamp display
  const lastUsedSession = recentSessions.find(s => s.status === 'USED' && s.usedAt);
  const lastVoteTime = lastUsedSession?.usedAt 
    ? new Date(lastUsedSession.usedAt.toMillis()).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    : null;

  // Helper: get house name by ID for session log
  const getHouseName = (houseId: string): string => {
    const house = houses.find(h => h.id === houseId);
    return house ? house.name : houseId?.substring(0, 6) || '—';
  };

  // Helper: get candidate count for a house
  const getCandidateCount = (houseId: string): number => {
    return candidates.filter(c => c.houseId === houseId && !c.isDeleted).length;
  };

  return (
    <div className="p-8 max-w-[1040px] flex flex-col gap-8">
      
      {/* Page Header */}
      <div className="mb-4 border-b-2 border-[#1A1A2E] pb-2 flex justify-between items-end">
        <div>
          <h1 className="font-serif text-[32px] font-bold text-[#1A1A2E] m-0">Election Control</h1>
          <p className="font-sans text-base text-[#6B7280] mt-1">Manage the election lifecycle and voter sessions</p>
        </div>
      </div>

      <div className="flex gap-4">
        
        {/* LEFT COLUMN */}
        <div className="flex-[5.6] flex flex-col gap-4 min-w-[500px]">
          
          {/* ELECTION STATUS CARD */}
          <section className="bg-white border border-[#D4C9B0] border-t-4 border-t-[#1A1A2E] p-8">
            <h2 className="font-serif text-2xl font-bold text-[#1A1A2E] mb-6 uppercase tracking-wider border-b border-[#D4C9B0] pb-2">Poll Status Ledger</h2>
            
            <div className="flex justify-between items-center bg-[#F5F0E8] border border-[#D4C9B0] p-6 mb-8">
              <div>
                <span className="font-sans text-[14px] font-bold text-[#6B7280] uppercase tracking-widest block mb-2">Current State</span>
                {renderStatusBadge()}
              </div>
              <div className="text-right">
                <span className="font-sans text-[14px] font-bold text-[#6B7280] uppercase tracking-widest block mb-2">Total Votes Cast</span>
                <span className="font-serif text-4xl font-bold text-[#1A1A2E]">
                  {(election?.totalVotes || 0).toString().padStart(3, '0')}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              {status === 'IDLE' && (
                <div className="w-full flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-widest">Election Name</label>
                    <input 
                      type="text" 
                      value={electionNameInput}
                      onChange={(e) => setElectionNameInput(e.target.value)}
                      placeholder="e.g. Student Council Election 2026"
                      className="border border-[#D4C9B0] p-4 font-sans text-base w-full outline-none focus:border-[#FF6200]"
                    />
                  </div>
                  <button 
                    onClick={handleStart}
                    disabled={isProcessing || !electionNameInput.trim()}
                    className="w-full bg-[#138808] hover:bg-[#0A4A04] text-white font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Start Election
                  </button>
                </div>
              )}

              {status === 'ACTIVE' && (
                <>
                  <button 
                    onClick={handlePause}
                    disabled={isProcessing}
                    className="flex-1 bg-[#D97706] hover:bg-[#B45309] text-white font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Pause Election
                  </button>
                  <button 
                    onClick={handleEnd}
                    disabled={isProcessing}
                    className="flex-1 bg-white border border-red-600 text-red-600 hover:bg-red-50 font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    End Election
                  </button>
                </>
              )}

              {status === 'PAUSED' && (
                <>
                  <button 
                    onClick={handleResume}
                    disabled={isProcessing}
                    className="flex-1 bg-[#138808] hover:bg-[#0A4A04] text-white font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Resume Election
                  </button>
                  <button 
                    onClick={handleEnd}
                    disabled={isProcessing}
                    className="flex-1 bg-white border border-red-600 text-red-600 hover:bg-red-50 font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    End Election
                  </button>
                </>
              )}

              {status === 'ENDED' && (
                <button 
                  onClick={() => setShowResetConfirm(true)}
                  disabled={isProcessing}
                  className="w-full bg-white border border-red-600 text-red-600 hover:bg-red-50 font-sans text-sm font-bold uppercase py-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Reset Election Machine
                </button>
              )}
            </div>
          </section>

          {/* BALLOT AUTHORIZATION — PER-HOUSE CONTROLS */}
          <section className="bg-white border border-[#D4C9B0] p-8 flex flex-col">
            <h2 className="font-serif text-2xl font-bold text-[#1A1A2E] mb-6 uppercase tracking-wider border-b border-[#D4C9B0] pb-2">Ballot Authorization</h2>
            
            {houses.length === 0 ? (
              <div className="py-8 text-center text-[#6B7280] font-sans text-sm border border-[#D4C9B0] bg-[#F5F0E8]">
                No houses configured yet. Add houses first.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {houses.map((house) => {
                  const enabled = isHouseEnabled(house.id);
                  const candidateCount = getCandidateCount(house.id);
                  const isBusy = processingHouseId === house.id;

                  return (
                    <div
                      key={house.id}
                      className="flex items-center justify-between bg-[#F5F0E8] border border-[#D4C9B0] p-4"
                    >
                      {/* Left: color bar + house info */}
                      <div className="flex items-center gap-4">
                        <div className="w-1 h-10 shrink-0" style={{ backgroundColor: house.color }} />
                        <div className="flex flex-col">
                          <span className="font-sans text-base font-bold text-[#1A1A2E] uppercase tracking-wide">
                            {house.name}
                          </span>
                          <span className="font-sans text-xs text-[#6B7280] mt-0.5">
                            {candidateCount} candidate{candidateCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>

                      {/* Right: status badge + action button */}
                      <div className="flex items-center gap-4">
                        {/* Status badge */}
                        {enabled ? (
                          <div className="px-3 py-1 bg-[#138808]">
                            <span className="text-white text-[11px] font-bold uppercase tracking-wider font-sans">● OPEN</span>
                          </div>
                        ) : (
                          <div className="px-3 py-1 bg-[#6B7280]">
                            <span className="text-white text-[11px] font-bold uppercase tracking-wider font-sans">○ CLOSED</span>
                          </div>
                        )}

                        {/* Action button */}
                        {enabled ? (
                          <button
                            onClick={() => handleCloseHouse(house.id)}
                            disabled={isBusy || status !== 'ACTIVE'}
                            className="w-[180px] h-[44px] bg-[#1A1A2E] hover:bg-[#0D0D1A] text-white font-sans text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isBusy ? 'Closing...' : 'Close Voting'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleEnableHouse(house.id)}
                            disabled={isBusy || status !== 'ACTIVE'}
                            className="w-[180px] h-[44px] bg-[#138808] hover:bg-[#0A4A04] text-white font-sans text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isBusy ? 'Enabling...' : 'Enable Voting'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {lastVoteTime && (
              <p className="mt-4 text-center font-sans text-sm font-bold text-[#6B7280]">
                Last vote cast at {lastVoteTime}
              </p>
            )}
          </section>

        </div>

        {/* RIGHT COLUMN */}
        <div className="flex-[4.4] flex flex-col min-w-[380px]">
          
          {/* SESSION LOG CARD */}
          <section className="bg-white border border-[#D4C9B0] flex flex-col flex-1 max-h-[600px]">
            <div className="p-4 border-b border-[#D4C9B0] bg-[#1A1A2E] text-white">
              <h2 className="font-sans text-sm font-bold uppercase tracking-wider m-0">Recent Authorizations</h2>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2 bg-[#F5F0E8]">
              {recentSessions.length === 0 ? (
                <div className="p-4 text-center text-[#6B7280] font-sans text-sm">No sessions recorded yet.</div>
              ) : (
                recentSessions.map((session) => (
                  <div key={session.id} className="flex justify-between items-center p-3 border border-[#D4C9B0] bg-white">
                    <div>
                      <div className="font-sans text-sm font-bold text-[#1A1A2E]">
                        {getHouseName(session.houseId)} — Session {session.id.substring(0, 6)}
                      </div>
                      <div className="font-sans text-xs text-[#6B7280] mt-1">
                        Auth: {session.enabledAt ? new Date(session.enabledAt.toMillis()).toLocaleTimeString() : '--:--'}
                      </div>
                    </div>
                    {session.status === 'ENABLED' ? (
                      <div className="px-3 py-1 bg-[#FF6200] text-white font-sans text-[11px] font-bold uppercase tracking-wider">
                        OPEN
                      </div>
                    ) : session.status === 'USED' ? (
                      <div className="px-3 py-1 bg-[#138808] text-white font-sans text-[11px] font-bold uppercase tracking-wider">
                        VOTED
                      </div>
                    ) : (
                      <div className="px-3 py-1 bg-[#6B7280] text-white font-sans text-[11px] font-bold uppercase tracking-wider">
                        CLOSED
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

        </div>
      </div>

      {/* DANGER ZONE CONFIRM MODAL */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white border-2 border-red-600 p-8 max-w-lg w-full shadow-[8px_8px_0px_rgba(220,38,38,1)] flex flex-col text-center">
            <h2 className="font-serif text-3xl font-bold text-red-600 mb-4">CONFIRM RESET</h2>
            <p className="font-sans text-lg text-[#1A1A2E] mb-8 font-bold">
              WARNING: Resetting the election clears ALL local ballot data. This action is IRREVERSIBLE.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowResetConfirm(false)}
                disabled={isProcessing}
                className="flex-1 h-[56px] border-2 border-[#1A1A2E] text-[#1A1A2E] font-sans font-bold text-lg uppercase hover:bg-[#F5F0E8] transition-colors disabled:opacity-50"
              >
                CANCEL
              </button>
              <button
                onClick={handleReset}
                disabled={isProcessing}
                className="flex-1 h-[56px] bg-red-600 text-white font-sans font-bold text-lg uppercase hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                CONFIRM RESET
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
