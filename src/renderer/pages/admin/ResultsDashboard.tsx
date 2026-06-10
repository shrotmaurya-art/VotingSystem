import { useState, useMemo } from 'react';
import { useElection } from '../../../hooks/useElection';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';
import { exportToPDF, exportToExcel } from '../../../services/export';
import { buildHouseTallies } from '../../../services/analysis';
import toast from 'react-hot-toast';

export default function ResultsDashboard() {
  const { election, loading: electionLoading } = useElection();
  const { candidates, loading: candidatesLoading } = useCandidates();
  const { houses, loading: housesLoading } = useHouses();

  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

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

  const totalVotesCast = election?.totalVotes || 0;
  const numHouses = houses.length;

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
          exportToExcel(houseTallies, election);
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
            ● ELECTION IN PROGRESS — {numHouses} houses · {totalVotesCast} total votes cast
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
          
          {/* Winners Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {houseTallies.map((tally) => (
              <div 
                key={tally.house.id}
                className="bg-white border border-[#D4C9B0] flex flex-col p-5"
                style={{ borderTop: `4px solid ${tally.house.color}` }}
              >
                {/* TOP */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-full" style={{ backgroundColor: tally.house.color }} />
                  <span className="font-sans text-[11px] font-bold text-[#6B7280] uppercase tracking-widest">
                    {tally.house.name}
                  </span>
                </div>

                {/* MIDDLE */}
                {tally.winner && tally.winner.voteCount > 0 ? (
                  <div className="flex flex-col items-center py-2 flex-1">
                    <svg className="w-8 h-8 text-[#FFB800] mb-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
                    </svg>
                    <span 
                      className="font-sans text-[10px] font-bold uppercase tracking-widest mb-4"
                      style={{ color: tally.house.color }}
                    >
                      WINNER
                    </span>

                    <div 
                      className="w-[72px] h-[72px] rounded-full bg-white border-[3px] overflow-hidden shrink-0 flex items-center justify-center text-[#1A1A2E] font-bold text-2xl mb-3"
                      style={{ borderColor: tally.house.color }}
                    >
                      {tally.winner.photoBase64 ? (
                        <img src={tally.winner.photoBase64} alt="Winner" className="w-full h-full object-cover" />
                      ) : (
                        tally.winner.name.charAt(0)
                      )}
                    </div>
                    
                    <h3 className="font-serif text-[18px] font-bold text-[#1A1A2E] text-center leading-tight mb-1">
                      {tally.winner.name}
                    </h3>
                    <p className="font-sans text-[12px] text-[#6B7280] text-center mb-3">
                      {tally.winner.position}
                    </p>
                    
                    <div className="flex items-end gap-2 mt-auto">
                      <span className="font-serif text-[28px] font-bold leading-none" style={{ color: tally.house.color }}>
                        {tally.winner.voteCount}
                      </span>
                      <span className="font-sans text-[12px] font-bold text-[#6B7280] pb-1">
                        {tally.totalVotes > 0 ? ((tally.winner.voteCount / tally.totalVotes) * 100).toFixed(1) : '0.0'}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 flex-1">
                    <div className="w-[72px] h-[72px] rounded-full border-2 border-dashed border-[#D4C9B0] mb-4" />
                    <span className="font-sans text-[13px] italic text-[#6B7280]">
                      No votes yet
                    </span>
                  </div>
                )}

                {/* BOTTOM */}
                <div className="w-full h-[1px] bg-[#D4C9B0] mt-4 mb-3" />
                <span className="font-sans text-[11px] font-bold text-[#6B7280] text-center">
                  {tally.candidates.length} candidates competed
                </span>
              </div>
            ))}
          </div>

          {/* Per-House Candidate Tables */}
          <div className="flex flex-col gap-6 mt-4">
            {houseTallies.map((tally) => (
              <div key={`table-${tally.house.id}`} className="border border-[#D4C9B0] bg-white flex flex-col">
                <div 
                  className="p-4 bg-[#1A1A2E] border-b border-[#D4C9B0] flex items-center justify-between"
                  style={{ borderLeft: `4px solid ${tally.house.color}` }}
                >
                  <h3 className="font-serif text-lg font-bold text-white tracking-wider">{tally.house.name}</h3>
                  <span className="font-sans text-xs text-[#6B7280]">{tally.candidates.length} candidates</span>
                </div>
                
                <div className="flex flex-col">
                  {/* Header */}
                  <div className="flex items-center px-4 py-2 bg-[#1A1A2E] border-b border-[#D4C9B0]">
                    <div className="w-8 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px]">RNK</div>
                    <div className="flex-1 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] pl-4">CANDIDATE</div>
                    <div className="w-32 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-left">POSITION</div>
                    <div className="w-24 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">VOTES</div>
                    <div className="w-16 font-sans text-[11px] font-bold text-white uppercase tracking-[1.5px] text-right">%</div>
                  </div>
                  
                  {/* Rows */}
                  {tally.candidates.length === 0 ? (
                    <div className="p-8 text-center text-[#6B7280] font-sans">No candidates.</div>
                  ) : (
                    tally.candidates.map((candidate, index) => {
                      const isWinnerRow = index === 0 && candidate.voteCount > 0;
                      const pctNum = tally.totalVotes > 0 ? (candidate.voteCount / tally.totalVotes) * 100 : 0;
                      const pct = pctNum.toFixed(1) + '%';
                      
                      return (
                        <div 
                          key={candidate.id} 
                          className={`flex flex-col p-4 border-b border-[#D4C9B0] last:border-b-0 ${
                            isWinnerRow ? 'bg-[#FFF8E7]' : (index % 2 !== 0 ? 'bg-[#F5F0E8]' : 'bg-white')
                          }`}
                          style={{ borderLeft: isWinnerRow ? `4px solid ${tally.house.color}` : '4px solid transparent' }}
                        >
                          <div className="flex items-center justify-between mb-3">
                            {/* Rank */}
                            <div className="w-8 flex justify-center shrink-0">
                              {isWinnerRow ? (
                                <div 
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-white font-sans text-xs font-bold"
                                  style={{ backgroundColor: tally.house.color }}
                                >
                                  1
                                </div>
                              ) : (
                                <span className="font-sans text-sm font-bold text-[#1A1A2E]">{index + 1}</span>
                              )}
                            </div>
                            
                            {/* Photo + Name */}
                            <div className="flex-1 flex items-center gap-3 pl-4">
                              <div className="w-[32px] h-[32px] rounded-full bg-white border border-[#D4C9B0] overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold">
                                {candidate.photoBase64 ? (
                                  <img src={candidate.photoBase64} alt={candidate.name} className="w-full h-full object-cover" />
                                ) : candidate.name.charAt(0)}
                              </div>
                              <span className="font-serif text-[15px] font-bold text-[#1A1A2E] leading-tight">{candidate.name}</span>
                            </div>

                            {/* Position */}
                            <div className="w-32 font-sans text-xs text-[#6B7280] uppercase tracking-wider text-left">
                              {candidate.position}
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
                              style={{ width: `${pctNum}%`, backgroundColor: tally.house.color }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                  
                  {/* Footer */}
                  <div className="bg-[#F5F0E8] p-3 border-t border-[#D4C9B0] text-right">
                    <span className="font-sans text-xs font-bold text-[#6B7280] uppercase tracking-wider">
                      Total votes in {tally.house.name}: <span className="text-[#1A1A2E]">{tally.totalVotes}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Footer */}
          <div className="flex flex-col gap-2 mt-4 border-t border-[#D4C9B0] pt-6 items-end">
            {houseTallies.map(tally => (
              <span key={`footer-${tally.house.id}`} className="font-sans text-sm font-bold text-[#6B7280] uppercase tracking-wider">
                {tally.house.name}: <span className="text-[#1A1A2E]">{tally.totalVotes} votes</span>
              </span>
            ))}
            <div className="h-[1px] w-48 bg-[#D4C9B0] my-2" />
            <span className="font-sans text-base font-bold text-[#FF6200] uppercase tracking-wider">
              Grand Total: <span className="text-[#1A1A2E]">{totalVotesCast} votes</span> across all houses
            </span>
          </div>

        </div>

      </div>
    </div>
  );
}
