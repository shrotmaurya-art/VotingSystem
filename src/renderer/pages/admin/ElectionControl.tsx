import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useElection } from '../../../hooks/useElection';
import { useVotingSession } from '../../../hooks/useVotingSession';
import { subscribeToRecentSessions, enableNewSession } from '../../../services/firebase/voting';
import {
  startElection,
  pauseElection,
  resumeElection,
  endElection,
  resetElection
} from '../../../services/firebase/elections';

export default function ElectionControl() {
  const { election, loading: electionLoading } = useElection();
  const { isVotingEnabled } = useVotingSession();

  const [electionNameInput, setElectionNameInput] = useState('');
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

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

  const handleEnableNextVoter = async () => {
    if (!election?.id) return;
    setIsProcessing(true);
    try {
      await enableNewSession(election.id);
      toast.success('Ballot unit unlocked for next voter');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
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

          {/* VOTER SESSION CONTROL */}
          <section className="bg-white border border-[#D4C9B0] p-8 flex flex-col">
            <h2 className="font-serif text-2xl font-bold text-[#1A1A2E] mb-6 uppercase tracking-wider border-b border-[#D4C9B0] pb-2">Ballot Authorization</h2>
            
            <div className="flex-1 flex flex-col justify-center items-center text-center py-8 border border-[#D4C9B0] bg-[#F5F0E8] mb-6">
              {isVotingEnabled ? (
                <>
                  <h3 className="font-serif text-2xl font-bold text-[#138808] mb-2">Voter Session is OPEN</h3>
                  <p className="font-sans text-base text-[#6B7280] max-w-[80%]">The ballot unit is unlocked. Waiting for the current voter to cast their vote.</p>
                </>
              ) : (
                <>
                  <h3 className="font-serif text-2xl font-bold text-[#1A1A2E] mb-2">Ballot Unit Locked</h3>
                  <p className="font-sans text-base text-[#6B7280] max-w-[80%]">Enable the next session to allow a voter to cast their ballot.</p>
                </>
              )}
            </div>

            <button 
              onClick={handleEnableNextVoter}
              disabled={isProcessing || isVotingEnabled || status !== 'ACTIVE'}
              className="w-full h-[64px] bg-[#FF6200] hover:bg-[#E65800] text-white font-serif text-xl font-bold uppercase tracking-wider border border-[#D4C9B0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Enable Next Voter
            </button>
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
                      <div className="font-sans text-sm font-bold text-[#1A1A2E]">Session {session.id.substring(0, 6)}</div>
                      <div className="font-sans text-xs text-[#6B7280] mt-1">
                        Auth: {session.enabledAt ? new Date(session.enabledAt.toMillis()).toLocaleTimeString() : '--:--'}
                      </div>
                    </div>
                    {session.status === 'ENABLED' ? (
                      <div className="px-3 py-1 bg-[#FF6200] text-white font-sans text-[11px] font-bold uppercase tracking-wider">
                        OPEN
                      </div>
                    ) : (
                      <div className="px-3 py-1 bg-[#138808] text-white font-sans text-[11px] font-bold uppercase tracking-wider">
                        VOTED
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
