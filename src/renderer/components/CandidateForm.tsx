import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { addCandidate, updateCandidate } from '../../services/firebase/candidates';
import { convertImageToBase64 } from '../../services/utils/imageUtils';
import { useHouses } from '../../hooks/useHouses';
import type { Candidate } from '../../types/index';

interface CandidateFormProps {
  candidateToEdit?: Candidate | null;
  onSubmitComplete: () => void;
  onCancel: () => void;
}

export default function CandidateForm({
  candidateToEdit,
  onSubmitComplete,
  onCancel,
}: CandidateFormProps) {
  // Pull live houses from Firestore to populate dropdown
  const { houses, loading: housesLoading } = useHouses();

  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [houseId, setHouseId] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize form when editing
  useEffect(() => {
    if (candidateToEdit) {
      setName(candidateToEdit.name);
      setPosition(candidateToEdit.position);
      setHouseId(candidateToEdit.houseId);
      setPhotoPreview(candidateToEdit.photoBase64 || null);
      setPhotoFile(null);
    } else {
      setName('');
      setPosition('');
      setHouseId('');
      setPhotoPreview(null);
      setPhotoFile(null);
    }
  }, [candidateToEdit]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      toast.error('Image too large. Max 500KB.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid type. Only JPG, PNG, and WEBP allowed.');
      return;
    }

    setPhotoFile(file);
    if (photoPreview && photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (houses.length === 0) {
      toast.error('Please add a house first.');
      return;
    }
    if (!name.trim()) {
      toast.error('Candidate name is required.');
      return;
    }
    if (!position.trim()) {
      toast.error('Position is required.');
      return;
    }
    if (!houseId) {
      toast.error('Please assign a house.');
      return;
    }

    setSubmitting(true);
    try {
      let finalPhotoBase64 = candidateToEdit?.photoBase64 || '';
      if (photoFile) {
        finalPhotoBase64 = await convertImageToBase64(photoFile);
      }

      const payload = {
        name: name.trim(),
        position: position.trim(),
        houseId,
        photoBase64: finalPhotoBase64,
      };

      if (candidateToEdit) {
        await updateCandidate(candidateToEdit.id, payload);
        toast.success('Candidate updated.');
      } else {
        await addCandidate(payload);
        toast.success('Candidate added.');
      }

      onSubmitComplete();
    } catch (error) {
      console.error('[EVM] Candidate save error:', error);
      toast.error('Failed to save candidate.');
    } finally {
      setSubmitting(false);
    }
  };

  // Extract initials if no photo
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 0 || !parts[0]) return '??';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col h-full bg-surface-container-lowest font-sans">
      <div className="px-8 py-6 border-b border-admin-border bg-[#FAFAFA] flex justify-between items-center">
        <h3 className="font-serif text-admin-primary text-xl font-bold">
          {candidateToEdit ? 'Edit Candidate' : 'Add New Candidate'}
        </h3>
        <button onClick={onCancel} className="text-gray-400 hover:text-admin-primary transition-colors">
          ✕
        </button>
      </div>

      <div className="p-8 flex-1 overflow-y-auto">
        <form id="candidate-form" onSubmit={handleSubmit} className="flex flex-col gap-8">
          
          {/* PHOTO UPLOAD */}
          <div className="flex flex-col items-center gap-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-full border-2 border-dashed border-admin-border flex items-center justify-center bg-[#FAFAFA] cursor-pointer hover:bg-gray-100 transition-colors overflow-hidden group relative"
            >
              {photoPreview ? (
                <>
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center">
                    <span className="text-white text-[10px] font-bold uppercase tracking-widest">Change</span>
                  </div>
                </>
              ) : name.trim() ? (
                <span className="text-admin-primary text-2xl font-serif font-bold">
                  {getInitials(name)}
                </span>
              ) : (
                <span className="text-gray-400 text-3xl font-serif">+</span>
              )}
            </div>
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.15em]">
              Click to upload photo
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg, image/png, image/webp"
              className="hidden"
              onChange={handleFileChange}
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-6">
            {/* NAME */}
            <div className="flex flex-col gap-2">
              <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full border border-admin-border bg-surface-container-lowest px-4 py-3 text-sm focus:outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary transition-shadow"
                disabled={submitting}
                required
              />
            </div>

            {/* POSITION */}
            <div className="flex flex-col gap-2">
              <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
                Position / Post *
              </label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="e.g. District Representative"
                className="w-full border border-admin-border bg-surface-container-lowest px-4 py-3 text-sm focus:outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary transition-shadow"
                disabled={submitting}
                required
              />
            </div>

            {/* HOUSE */}
            <div className="flex flex-col gap-2">
              <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
                Assigned House *
              </label>
              {housesLoading ? (
                <div className="w-full border border-admin-border px-4 py-3 text-sm text-gray-500">
                  Loading houses...
                </div>
              ) : houses.length === 0 ? (
                <div className="w-full border border-admin-secondary bg-orange-50 px-4 py-3 text-sm text-admin-secondary">
                  Please add a house first.
                </div>
              ) : (
                <select
                  value={houseId}
                  onChange={(e) => setHouseId(e.target.value)}
                  className="w-full border border-admin-border bg-surface-container-lowest px-4 py-3 text-sm focus:outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary transition-shadow appearance-none"
                  disabled={submitting}
                  required
                >
                  <option value="" disabled>Select assigned house</option>
                  {houses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </form>
      </div>

      <div className="p-8 border-t border-admin-border bg-[#FAFAFA] flex justify-end gap-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="text-gray-500 hover:text-admin-primary text-xs font-bold uppercase tracking-[0.15em] transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="candidate-form"
          disabled={submitting || houses.length === 0}
          className="bg-admin-primary px-6 h-[48px] text-white font-sans text-xs font-bold uppercase tracking-[0.15em] flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {submitting ? 'Saving...' : 'Save Candidate'}
        </button>
      </div>
    </div>
  );
}
