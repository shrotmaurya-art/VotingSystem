import { useState, useMemo } from 'react';
import { useElection } from '../../../hooks/useElection';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';
import { exportToPDF, exportToExcel } from '../../../services/export';
import toast from 'react-hot-toast';

export default function ResultsDashboard() {
  const { election, loading: electionLoading } = useElection();
  const { candidates, loading: candidatesLoading } = useCandidates();
  const { houses, loading: housesLoading } = useHouses();

  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const loading = electionLoading || candidatesLoading || housesLoading;

  const sortedCandidates = useMemo(() => {
    return [...candidates]
      .filter((c) => !c.isDeleted)
      .sort((a, b) => b.voteCount - a.voteCount);
  }, [candidates]);

  const houseTotals = useMemo(() => {
    return [...houses].map((house) => {
      const total = sortedCandidates
        .filter((c) => c.houseId === house.id)
        .reduce((sum, c) => sum + c.voteCount, 0);
      return { ...house, totalVotes: total };
    }).sort((a, b) => b.totalVotes - a.totalVotes);
  }, [houses, sortedCandidates]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#FF6200] border-t-transparent animate-spin" />
      </div>
    );
  }

  const status = election?.status || 'IDLE';

  if (status === 'IDLE') {
    return (
      <div className="p-8 max-w-[1040px] w-full flex flex-col">
        <div className="w-full bg-[#1A1A2E] p-6 text-center">
          <h2 className="font-serif text-[20px] font-bold text-white tracking-[2px] uppercase">
            ELECTION HAS NOT STARTED YET
          </h2>
          <p className="font-sans text-[14px] text-[#6B7280] mt-2">
            Results will appear here once the election begins.
          </p>
        </div>
      </div>
    );
  }

  const totalVotesCast = Math.max(election?.totalVotes || 1, 1);
  const winner = sortedCandidates.length > 0 ? sortedCandidates[0] : null;
  const winnerHouse = winner ? houses.find(h => h.id === winner.houseId) : null;

  const handleExportPDF = async () => {
    setIsExportingPDF(true);
    try {
      await exportToPDF();
      toast.success('PDF exported successfully');
    } catch (error: any) {
      toast.error('Failed to export PDF: ' + error.message);
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExportingExcel(true);
    try {
      // Small timeout to allow spinner to render
      setTimeout(() => {
        try {
          if (!election) throw new Error("No active election data");
          exportToExcel(sortedCandidates, houses, election);
          toast.success('Excel exported successfully');
        } catch (err: any) {
          toast.error('Failed to export Excel: ' + err.message);
        } finally {
          setIsExportingExcel(false);
        }
      }, 50);
    } catch (error) {
      setIsExportingExcel(false);
    }
  };

  const Spinner = () => (
    <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin mr-2" />
  );

  return (
    <div className="w-full h-full flex flex-col relative overflow-y-auto">
      
      {status === 'ACTIVE' && (
        <div className="w-full bg-[#FFF8E7] border-b-[2px] border-[#FF6200] py-2 px-6 flex justify-center sticky top-0 z-10 shrink-0">
          <span className="font-sans text-[11px] font-bold text-[#FF6200] uppercase tracking-[1.5px]">
            ● ELECTION IN PROGRESS — Results update in real time
          </span>
        </div>
      )}

      <div className="p-8 max-w-[1040px] w-full mx-auto flex flex-col gap-6">
        
        {/* Top Actions Row */}
        <div className="flex justify-between items-end pb-4 border-b border-[#D4C9B0]">
          <div>
            <h1 className="font-serif text-3xl font-bold text-[#1A1A2E] m-0">Election Results</h1>
            <p className="font-sans text-base text-[#6B7280] mt-1">{election?.name}</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleExportPDF}
              disabled={isExportingPDF || isExportingExcel}
              className="h-[48px] px-6 bg-[#1A1A2E] text-white font-sans text-sm font-bold uppercase flex items-center justify-center transition-colors disabled:bg-[#DDDDDD] disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              {isExportingPDF && <Spinner />}
              Export PDF
            </button>
            <button 
              onClick={handleExportExcel}
              disabled={isExportingPDF || isExportingExcel}
              className="h-[48px] px-6 bg-[#138808] text-white font-sans text-sm font-bold uppercase flex items-center justify-center transition-colors disabled:bg-[#DDDDDD] disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              {isExportingExcel && <Spinner />}
              Export Excel
            </button>
          </div>
        </div>

        {/* RESULTS CAPTURE AREA */}
        <div id="results-capture-area" className="flex flex-col gap-8 bg-[#F5F0E8] p-4 -mx-4">
          
          {/* Winner Section */}
          {winner && (
            <div className="w-full bg-[#1A1A2E] p-8 flex items-center relative overflow-hidden border border-[#D4C9B0]">
              {/* Decorative SVG Trophy Background */}
              <svg className="absolute left-[-20px] top-[-20px] w-48 h-48 opacity-10 text-[#FF6200]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
              </svg>
              
              <div className="flex-1 flex flex-col items-center z-10 relative">
                <span className="font-sans text-[11px] font-bold text-[#FF6200] uppercase tracking-[1.5px] mb-4">
                  WINNER
                </span>
                
                <div className="flex items-center gap-8">
                  {/* Photo is the only rounded-full exception */}
                  <div className="w-[96px] h-[96px] rounded-full bg-white border-4 border-[#FF6200] overflow-hidden shrink-0 flex items-center justify-center text-[#1A1A2E] font-bold text-2xl">
                    {winner.photoBase64 ? (
                      <img src={winner.photoBase64} alt="Winner" className="w-full h-full object-cover" />
                    ) : (
                      winner.name.charAt(0)
                    )}
                  </div>
                  
                  <div className="flex flex-col">
                    <h2 className="font-serif text-[28px] font-bold text-white leading-tight">
                      {winner.name}
                    </h2>
                    
                    <div className="flex items-center gap-4 mt-2">
                      <div className="border border-[#FF6200] px-2 py-1 bg-transparent">
                        <span className="font-sans text-xs font-bold text-[#FF6200] uppercase tracking-wider">
                          {winnerHouse?.name || 'Unknown'}
                        </span>
                      </div>
                      <span className="font-serif text-[36px] font-bold text-[#FF6200] leading-none">
                        {winner.voteCount}
                      </span>
                      <span className="font-sans text-sm text-[#6B7280] uppercase tracking-wider self-end pb-1">
                        Votes
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grid for Tables */}
          <div className="grid grid-cols-2 gap-6 items-start">
            
            {/* Candidate Results Table */}
            <div className="border border-[#D4C9B0] bg-white flex flex-col">
              <div className="p-4 bg-[#1A1A2E] border-b border-[#D4C9B0]">
                <h3 className="font-serif text-lg font-bold text-white tracking-wider">Candidate Tally</h3>
              </div>
              
              <div className="flex flex-col">
                {/* Header */}
                <div className="flex items-center px-4 py-2 bg-[#1A1A2E] border-b border-[#D4C9B0]">
                  <div className="w-8 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px]">RNK</div>
                  <div className="flex-1 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] pl-4">CANDIDATE</div>
                  <div className="w-24 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">VOTES</div>
                  <div className="w-16 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">%</div>
                </div>
                
                {/* Rows */}
                {sortedCandidates.map((candidate, index) => {
                  const house = houses.find(h => h.id === candidate.houseId);
                  const isWinnerRow = index === 0 && candidate.voteCount > 0;
                  const pctNum = (candidate.voteCount / totalVotesCast) * 100;
                  const pct = pctNum.toFixed(1) + '%';
                  
                  return (
                    <div 
                      key={candidate.id} 
                      className={`flex flex-col p-4 border-b border-[#D4C9B0] last:border-b-0 ${
                        isWinnerRow ? 'bg-[#FFF8E7] border-l-[4px] border-l-[#FF6200]' : (index % 2 !== 0 ? 'bg-[#F5F0E8] border-l-[4px] border-l-transparent' : 'bg-white border-l-[4px] border-l-transparent')
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        {/* Rank */}
                        <div className="w-8 flex justify-center shrink-0">
                          {isWinnerRow ? (
                            <div className="w-6 h-6 rounded-full bg-[#FF6200] flex items-center justify-center text-white font-sans text-xs font-bold">1</div>
                          ) : (
                            <span className="font-sans text-sm font-bold text-[#1A1A2E]">{index + 1}</span>
                          )}
                        </div>
                        
                        {/* Photo + Name + House */}
                        <div className="flex-1 flex items-center gap-3 pl-4">
                          <div className="w-[32px] h-[32px] rounded-full bg-white border border-[#D4C9B0] overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold">
                            {candidate.photoBase64 ? (
                              <img src={candidate.photoBase64} alt={candidate.name} className="w-full h-full object-cover" />
                            ) : candidate.name.charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-serif text-[15px] font-bold text-[#1A1A2E] leading-tight">{candidate.name}</span>
                            <span className="font-sans text-[10px] text-[#6B7280] uppercase tracking-wider">{house?.name}</span>
                          </div>
                        </div>
                        
                        {/* Votes */}
                        <div className="w-24 text-right font-serif text-lg font-bold text-[#1A1A2E]">
                          {candidate.voteCount}
                        </div>
                        
                        {/* % */}
                        <div className="w-16 text-right font-sans text-sm font-bold text-[#6B7280]">
                          {pct}
                        </div>
                      </div>
                      
                      {/* Bar */}
                      <div className="w-full h-[8px] bg-[#E8DFD0]">
                        <div 
                          className="h-full transition-all duration-1000" 
                          style={{ width: `${pctNum}%`, backgroundColor: house?.color || '#1A1A2E' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* House Results Table */}
            <div className="border border-[#D4C9B0] bg-white flex flex-col">
              <div className="p-4 bg-[#1A1A2E] border-b border-[#D4C9B0]">
                <h3 className="font-serif text-lg font-bold text-white tracking-wider">House Tally</h3>
              </div>
              
              <div className="flex flex-col">
                {/* Header */}
                <div className="flex items-center px-4 py-2 bg-[#1A1A2E] border-b border-[#D4C9B0]">
                  <div className="w-8 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px]">RNK</div>
                  <div className="flex-1 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] pl-4">HOUSE</div>
                  <div className="w-24 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">VOTES</div>
                  <div className="w-16 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">%</div>
                </div>
                
                {/* Rows */}
                {houseTotals.map((house, index) => {
                  const pctNum = (house.totalVotes / totalVotesCast) * 100;
                  const pct = pctNum.toFixed(1) + '%';
                  
                  return (
                    <div 
                      key={house.id} 
                      className={`flex flex-col p-4 border-b border-[#D4C9B0] last:border-b-0 ${
                        index % 2 !== 0 ? 'bg-[#F5F0E8]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-8 flex justify-center shrink-0">
                          <span className="font-sans text-sm font-bold text-[#1A1A2E]">{index + 1}</span>
                        </div>
                        
                        <div className="flex-1 flex items-center gap-3 pl-4">
                          <div className="w-[28px] h-[28px] rounded-full bg-white border border-[#D4C9B0] overflow-hidden shrink-0 flex items-center justify-center">
                            {house.logoBase64 ? (
                              <img src={house.logoBase64} alt={house.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full" style={{ backgroundColor: house.color }} />
                            )}
                          </div>
                          <span className="font-serif text-[15px] font-bold text-[#1A1A2E]">{house.name}</span>
                        </div>
                        
                        <div className="w-24 text-right font-serif text-lg font-bold text-[#1A1A2E]">
                          {house.totalVotes}
                        </div>
                        
                        <div className="w-16 text-right font-sans text-sm font-bold text-[#6B7280]">
                          {pct}
                        </div>
                      </div>
                      
                      {/* Bar */}
                      <div className="w-full h-[8px] bg-[#E8DFD0]">
                        <div 
                          className="h-full transition-all duration-1000" 
                          style={{ width: `${pctNum}%`, backgroundColor: house.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
          
          {/* Footer */}
          <div className="text-center mt-4 border-t border-[#D4C9B0] pt-4">
            <span className="font-sans text-sm font-bold text-[#6B7280] uppercase tracking-wider">
              Total votes cast: <span className="text-[#1A1A2E]">{election?.totalVotes || 0}</span>
            </span>
          </div>

        </div>

      </div>
    </div>
  );
}
