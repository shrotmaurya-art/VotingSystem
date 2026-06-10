import { useMemo } from 'react';
import { useElection } from '../../../hooks/useElection';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';
import { buildHouseTallies } from '../../../services/analysis';

export default function AdminOverview() {
  const { election, loading: electionLoading } = useElection();
  const { candidates, loading: candidatesLoading } = useCandidates();
  const { houses, loading: housesLoading } = useHouses();

  const loading = electionLoading || candidatesLoading || housesLoading;

  const houseTallies = useMemo(() => {
    return buildHouseTallies(houses, candidates);
  }, [houses, candidates]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#FF6200] border-t-transparent animate-spin" />
      </div>
    );
  }

  const isElectionActive = election?.status === 'ACTIVE';

  return (
    <div className="p-8 max-w-[1000px] flex flex-col gap-8">
      
      {/* Context Header */}
      <div className="flex justify-between items-end border-b border-[#D4C9B0] pb-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#1A1A2E]">Overview</h2>
          <p className="font-sans text-base text-[#6B7280]">
            {election?.name || 'No Election Configured'}
          </p>
        </div>
        <div className="border border-[#D4C9B0] bg-white px-3 py-1 flex items-center gap-2">
          <span className={`text-[10px] ${isElectionActive ? 'text-[#138808]' : 'text-[#6B7280]'}`}>●</span>
          <span className="font-sans text-[14px] font-bold tracking-widest text-[#1A1A2E]">
            {election?.status || 'IDLE'}
          </span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-[#D4C9B0] border-l-[4px] border-l-[#1A1A2E] p-6 flex flex-col gap-2">
          <span className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-widest">Total Votes</span>
          <span className="font-serif text-4xl font-bold text-[#1A1A2E]">{election?.totalVotes || 0}</span>
        </div>
        <div className="bg-white border border-[#D4C9B0] border-l-[4px] border-l-[#FF6200] p-6 flex flex-col gap-2">
          <span className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-widest">Candidates</span>
          <span className="font-serif text-4xl font-bold text-[#1A1A2E]">{candidates.length}</span>
        </div>
        <div className="bg-white border border-[#D4C9B0] border-l-[4px] border-l-[#138808] p-6 flex flex-col gap-2">
          <span className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-widest">Houses</span>
          <span className="font-serif text-4xl font-bold text-[#1A1A2E]">{houses.length}</span>
        </div>
        <div className="bg-white border border-[#D4C9B0] border-l-[4px] border-l-[#D97706] p-6 flex flex-col gap-2">
          <span className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-widest">Sessions Used</span>
          {/* A used session equals a vote, so we use totalVotes */}
          <span className="font-serif text-4xl font-bold text-[#1A1A2E]">{election?.totalVotes || 0}</span>
        </div>
      </div>

      {/* Live Vote Tally Area */}
      <div className="bg-white border border-[#D4C9B0] flex flex-col mt-4">
        <div className="p-6 border-b border-[#D4C9B0] bg-[#1A1A2E] text-white">
          <h3 className="font-serif text-xl font-bold uppercase tracking-wider">Live Vote Tally</h3>
        </div>
        
        <div className="p-6 flex flex-col gap-[20px]">
          {houseTallies.length === 0 ? (
            <div className="py-8 text-center text-[#6B7280] font-sans">No houses found.</div>
          ) : (
            houseTallies.map((tally) => (
              <div key={tally.house.id} className="flex flex-col border border-[#D4C9B0]">
                {/* SECTION HEADER */}
                <div 
                  className="bg-[#1A1A2E] p-4 flex justify-between items-center"
                  style={{ borderLeft: `4px solid ${tally.house.color}` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full" style={{ backgroundColor: tally.house.color }} />
                    <span className="font-sans text-base font-bold text-white uppercase tracking-wider">
                      {tally.house.name}
                    </span>
                  </div>
                  <div className="font-sans text-xs font-bold text-[#FF6200] uppercase tracking-widest">
                    TOTAL: {tally.totalVotes} votes
                  </div>
                </div>

                {/* WINNER ROW */}
                {tally.winner && tally.winner.voteCount > 0 && (
                  <div 
                    className="bg-[#FFF8E7] p-3 flex items-center justify-between"
                    style={{ borderBottom: `2px solid ${tally.house.color}` }}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-[#FFB800]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
                        </svg>
                        <span className="font-sans text-[10px] font-bold text-[#6B7280] uppercase tracking-wider">LEADING:</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-white border border-[#D4C9B0] overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold">
                          {tally.winner.photoBase64 ? (
                            <img src={tally.winner.photoBase64} alt={tally.winner.name} className="w-full h-full object-cover" />
                          ) : (
                            tally.winner.name.charAt(0)
                          )}
                        </div>
                        <span className="font-serif text-[15px] font-bold text-[#1A1A2E]">{tally.winner.name}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="font-serif text-lg font-bold text-[#1A1A2E]">{tally.winner.voteCount}</span>
                      <span className="font-sans text-xs font-bold text-[#6B7280]">
                        {tally.totalVotes > 0 ? ((tally.winner.voteCount / tally.totalVotes) * 100).toFixed(1) : '0.0'}%
                      </span>
                    </div>
                  </div>
                )}

                {/* CANDIDATE ROWS */}
                <div className="flex flex-col">
                  {tally.candidates.length === 0 ? (
                    <div className="p-4 text-center text-[#6B7280] font-sans text-sm bg-white">
                      No candidates in this house yet.
                    </div>
                  ) : (
                    tally.candidates.map((candidate, index) => {
                      const maxHouseVotes = Math.max(tally.totalVotes || 1, 1);
                      const barWidth = `${(candidate.voteCount / maxHouseVotes) * 100}%`;
                      const percentage = tally.totalVotes > 0 
                        ? ((candidate.voteCount / tally.totalVotes) * 100).toFixed(1)
                        : '0.0';

                      return (
                        <div 
                          key={candidate.id}
                          className={`flex items-center p-3 border-b border-[#D4C9B0] last:border-b-0 ${
                            index % 2 !== 0 ? 'bg-[#F5F0E8]' : 'bg-white'
                          }`}
                        >
                          <div className="w-8 font-bold text-center font-sans text-sm text-[#6B7280]">{index + 1}</div>
                          
                          <div className="flex-1 flex items-center gap-3 pl-2">
                            <div className="w-7 h-7 rounded-full bg-white border border-[#D4C9B0] overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold">
                              {candidate.photoBase64 ? (
                                <img src={candidate.photoBase64} alt={candidate.name} className="w-full h-full object-cover" />
                              ) : (
                                candidate.name.charAt(0)
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-sans text-sm font-bold text-[#1A1A2E]">{candidate.name}</span>
                              <span className="font-sans text-[10px] text-[#6B7280] uppercase tracking-wider">
                                {candidate.position}
                              </span>
                            </div>
                          </div>

                          <div className="w-40 flex items-center gap-3 mr-4">
                            <div className="font-serif text-lg font-bold text-[#1A1A2E] w-8 text-right">{candidate.voteCount}</div>
                            <div className="flex-1 h-1.5 bg-[#E8DFD0]">
                              <div 
                                className="h-full transition-all duration-500 ease-out" 
                                style={{ width: barWidth, backgroundColor: tally.house.color }} 
                              />
                            </div>
                          </div>

                          <div className="w-12 text-right font-sans text-xs font-bold text-[#6B7280]">
                            {percentage}%
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
