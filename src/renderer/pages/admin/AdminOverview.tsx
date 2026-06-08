import { useMemo } from 'react';
import { useElection } from '../../../hooks/useElection';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';

export default function AdminOverview() {
  const { election, loading: electionLoading } = useElection();
  const { candidates, loading: candidatesLoading } = useCandidates();
  const { houses, loading: housesLoading } = useHouses();

  const loading = electionLoading || candidatesLoading || housesLoading;

  // Sort candidates by voteCount descending
  const sortedCandidates = useMemo(() => {
    return [...candidates].sort((a, b) => b.voteCount - a.voteCount);
  }, [candidates]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#FF6200] border-t-transparent animate-spin" />
      </div>
    );
  }

  const isElectionActive = election?.status === 'ACTIVE';
  const maxVotes = Math.max(election?.totalVotes || 1, 1);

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
        
        <div className="p-6 flex flex-col gap-2">
          {/* Header Row */}
          <div className="flex items-center text-[#6B7280] font-sans text-[11px] font-bold uppercase tracking-[1.5px] border-b border-[#D4C9B0] pb-2 px-2">
            <div className="w-12">RNK</div>
            <div className="flex-1">CANDIDATE</div>
            <div className="w-48">VOTES</div>
            <div className="w-16 text-right">%</div>
          </div>

          {/* Data Rows */}
          {sortedCandidates.length === 0 ? (
            <div className="py-8 text-center text-[#6B7280] font-sans">No candidates found.</div>
          ) : (
            sortedCandidates.map((candidate, index) => {
              const house = houses.find((h) => h.id === candidate.houseId);
              const percentage = election?.totalVotes 
                ? ((candidate.voteCount / election.totalVotes) * 100).toFixed(1) 
                : '0.0';
              const barWidth = `${(candidate.voteCount / maxVotes) * 100}%`;

              return (
                <div 
                  key={candidate.id}
                  className={`flex items-center border border-[#D4C9B0] p-2 transition-colors ${
                    index % 2 === 0 ? 'bg-[#F5F0E8]' : 'bg-white'
                  }`}
                >
                  <div className="w-12 font-bold text-center font-sans text-[#1A1A2E]">{index + 1}</div>
                  <div className="flex-1 flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#F5F0E8] border border-[#D4C9B0] overflow-hidden shrink-0">
                      <img src={candidate.photoBase64} alt={candidate.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-serif text-base font-bold text-[#1A1A2E]">{candidate.name}</span>
                      <span className="font-sans text-xs text-[#6B7280] uppercase tracking-wider">
                        {candidate.position} • {house?.name || 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="w-48 flex items-center gap-3">
                    <div className="font-serif text-xl font-bold text-[#1A1A2E] w-10">{candidate.voteCount}</div>
                    <div className="flex-1 h-2 bg-[#F5F0E8] border border-[#D4C9B0]">
                      <div 
                        className="h-full transition-all duration-500 ease-out" 
                        style={{ width: barWidth, backgroundColor: house?.color || '#1A1A2E' }} 
                      />
                    </div>
                  </div>
                  <div className="w-16 text-right font-sans text-sm font-bold text-[#1A1A2E]">{percentage}%</div>
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
}
