import { useState } from 'react';
import toast from 'react-hot-toast';
import { useCandidates } from '../../../hooks/useCandidates';
import { useHouses } from '../../../hooks/useHouses';
import { deleteCandidate } from '../../../services/firebase/candidates';
import CandidateForm from '../../components/CandidateForm';
import type { Candidate } from '../../../types/index';

export default function CandidateList() {
  const { candidates, loading: candidatesLoading, error: candidatesError } = useCandidates();
  const { houses, loading: housesLoading } = useHouses();
  
  const [candidateToEdit, setCandidateToEdit] = useState<Candidate | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleAddClick = () => {
    setCandidateToEdit(null);
    setIsDrawerOpen(true);
  };

  const handleEditClick = (candidate: Candidate) => {
    setCandidateToEdit(candidate);
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    setCandidateToEdit(null);
  };

  const handleDelete = async (candidate: Candidate) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${candidate.name}?\n\nNote: Their vote count will be preserved for auditing, but they will be removed from all screens.`
    );
    if (!confirmDelete) return;

    setDeletingId(candidate.id);
    try {
      await deleteCandidate(candidate.id);
      toast.success(`${candidate.name} deleted.`);
    } catch (err) {
      toast.error('Failed to delete candidate.');
    } finally {
      setDeletingId(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 0 || !parts[0]) return '??';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };



  // ---------------------------------------------------------------------------
  // Grouping Logic
  // ---------------------------------------------------------------------------
  // Group candidates by house so we can render house headers
  const candidatesByHouse: Record<string, Candidate[]> = {};
  houses.forEach(h => {
    candidatesByHouse[h.id] = [];
  });
  
  // Also collect candidates whose house might have been deleted (edge case) or not loaded
  const unassigned: Candidate[] = [];

  candidates.forEach(c => {
    if (candidatesByHouse[c.houseId]) {
      candidatesByHouse[c.houseId].push(c);
    } else {
      unassigned.push(c);
    }
  });

  const loading = candidatesLoading || housesLoading;
  const error = candidatesError;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex h-screen bg-admin-background font-sans overflow-hidden">
      
      {/* ── Main Content Area ───────────────────────────────────── */}
      <main className="flex-1 flex flex-col p-8 overflow-y-auto relative">
        
        {/* Header */}
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-admin-primary mb-1">
              Candidates
            </h2>
            <p className="text-gray-500 text-sm">
              Manage election candidates and ballot assignments
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="bg-admin-secondary text-white px-6 h-[44px] flex items-center justify-center font-bold text-xs uppercase tracking-[0.15em] hover:opacity-90 transition-opacity"
          >
            Add Candidate
          </button>
        </div>
        
        {/* Divider line */}
        <div className="w-full h-[2px] bg-admin-secondary mb-8" />

        {/* Loading / Error / Empty */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-admin-primary border-t-transparent animate-spin" />
          </div>
        ) : error ? (
          <div className="p-4 border border-admin-secondary bg-orange-50 text-admin-secondary text-sm font-semibold">
            ⚠ Failed to load candidates.
          </div>
        ) : candidates.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-admin-border bg-white p-12">
            <p className="text-admin-primary font-bold text-lg mb-2">No candidates yet</p>
            <p className="text-gray-400 text-sm">Click 'Add Candidate' to assign someone to a house.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10 pb-12">
            {/* Render each house block */}
            {houses.map(house => {
              const houseCandidates = candidatesByHouse[house.id];
              if (houseCandidates.length === 0) return null;

              return (
                <div key={house.id} className="flex flex-col gap-4">
                  {/* House Section Header */}
                  <div className="flex items-center gap-3 border-b border-admin-border pb-2">
                    <div className="w-4 h-4" style={{ backgroundColor: house.color }} />
                    <h3 className="font-serif font-bold text-lg text-admin-primary">
                      {house.name}
                    </h3>
                    <span className="ml-auto text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {houseCandidates.length} Candidates
                    </span>
                  </div>

                  {/* Candidates Grid */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
                    {houseCandidates.map(candidate => (
                      <div
                        key={candidate.id}
                        className="bg-white border border-admin-border p-6 flex flex-col gap-5 relative group"
                        style={{ borderLeftWidth: '4px', borderLeftColor: house.color }}
                      >
                        <div className="flex justify-between items-start">
                          {/* Photo (48px per requirements) */}
                          <div
                            className="w-[48px] h-[48px] rounded-full border-2 bg-gray-100 flex items-center justify-center overflow-hidden shrink-0"
                            style={{ borderColor: house.color }}
                          >
                            {candidate.photoBase64 ? (
                              <img
                                src={candidate.photoBase64}
                                alt={candidate.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-gray-500 font-serif font-bold text-sm">
                                {getInitials(candidate.name)}
                              </span>
                            )}
                          </div>

                          {/* House Badge */}
                          <div className="border border-admin-border px-2 py-1 bg-[#FAFAFA] flex items-center gap-2">
                            <div className="w-2 h-2" style={{ backgroundColor: house.color }} />
                            <span className="text-[10px] uppercase font-bold text-admin-primary tracking-widest">
                              {house.name}
                            </span>
                          </div>
                        </div>

                        {/* Name & Position */}
                        <div>
                          <h4 className="font-serif text-xl font-bold text-admin-primary leading-tight mb-1">
                            {candidate.name}
                          </h4>
                          <p className="text-[11px] text-gray-500 uppercase tracking-widest">
                            {candidate.position}
                          </p>
                        </div>

                        {/* Footer: Votes & Actions */}
                        <div className="mt-auto pt-4 border-t border-admin-border flex justify-between items-center">
                          <span className="text-sm text-gray-500 font-sans">
                            Votes: <strong className="text-admin-primary">{candidate.voteCount}</strong>
                          </span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditClick(candidate)}
                              disabled={deletingId === candidate.id}
                              className="px-3 py-1.5 border border-admin-primary text-admin-primary text-[10px] font-bold uppercase tracking-widest hover:bg-admin-primary hover:text-white transition-colors disabled:opacity-50"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(candidate)}
                              disabled={deletingId === candidate.id}
                              className="px-3 py-1.5 border border-error text-error text-[10px] font-bold uppercase tracking-widest hover:bg-error hover:text-white transition-colors disabled:opacity-50"
                            >
                              {deletingId === candidate.id ? '...' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Render unassigned (edge case if house deleted somehow without candidates being cleaned up) */}
            {unassigned.length > 0 && (
              <div className="flex flex-col gap-4 mt-8">
                <div className="flex items-center gap-3 border-b border-admin-border pb-2">
                  <div className="w-4 h-4 bg-gray-400" />
                  <h3 className="font-serif font-bold text-lg text-gray-600">
                    Unassigned / Orphaned
                  </h3>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
                  {/* ... rendering unassigned similarly ... */}
                  {unassigned.map(candidate => (
                    <div
                      key={candidate.id}
                      className="bg-gray-50 border border-admin-border border-l-4 border-l-gray-400 p-6 flex flex-col gap-5 relative"
                    >
                      <h4 className="font-serif text-xl font-bold text-gray-600">{candidate.name}</h4>
                      <p className="text-xs text-error font-bold uppercase">Invalid House ID</p>
                      <div className="mt-auto pt-4 border-t border-admin-border flex justify-end">
                        <button
                          onClick={() => handleDelete(candidate)}
                          className="px-3 py-1.5 border border-error text-error text-[10px] font-bold uppercase tracking-widest hover:bg-error hover:text-white transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Right Drawer (Add/Edit) ──────────────────────────────── */}
      {/* Uses a dark overlay because of absolute positioning */}
      {isDrawerOpen && (
        <>
          <div 
            className="absolute inset-0 bg-admin-primary/20 z-10"
            onClick={handleDrawerClose}
          />
          <aside className="absolute right-0 top-0 h-full w-[420px] bg-white border-l-2 border-admin-primary z-20 flex flex-col shadow-none transition-transform">
            <CandidateForm
              candidateToEdit={candidateToEdit}
              onSubmitComplete={handleDrawerClose}
              onCancel={handleDrawerClose}
            />
          </aside>
        </>
      )}
    </div>
  );
}
