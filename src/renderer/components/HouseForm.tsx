import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { addHouse, updateHouse } from '../../services/firebase/houses';
import { convertImageToBase64 } from '../../services/utils/imageUtils';
import type { House } from '../../types/index';

interface HouseFormProps {
  houseToEdit?: House | null;
  onSubmitComplete: () => void;
  onCancel: () => void;
}

export default function HouseForm({ houseToEdit, onSubmitComplete, onCancel }: HouseFormProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#1A1A2E');
  const [description, setDescription] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  
  // Stores the object URL for the local preview or the existing Base64
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize form when houseToEdit changes
  useEffect(() => {
    if (houseToEdit) {
      setName(houseToEdit.name);
      setColor(houseToEdit.color);
      setDescription(houseToEdit.description || '');
      setLogoPreview(houseToEdit.logoBase64);
      setLogoFile(null); // Clear any pending new file upload
    } else {
      // Reset for Add mode
      setName('');
      setColor('#1A1A2E');
      setDescription('');
      setLogoPreview(null);
      setLogoFile(null);
    }
  }, [houseToEdit]);

  // Clean up object URLs on unmount or new file select
  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Validate File Size (Max 500KB)
    if (file.size > 500 * 1024) {
      toast.error('Image too large. Max 500KB.');
      return;
    }

    // 2. Validate File Type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid type. Only JPG, PNG, and WEBP allowed.');
      return;
    }

    // 3. Set Preview and Store File
    setLogoFile(file);
    if (logoPreview && logoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('House name is required.');
      return;
    }
    if (!logoPreview && !logoFile) {
      toast.error('A logo or emblem is required.');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Process new image if uploaded
      let finalLogoBase64 = houseToEdit?.logoBase64 || '';
      if (logoFile) {
        finalLogoBase64 = await convertImageToBase64(logoFile);
      }

      // 2. Prepare payload
      const payload = {
        name: name.trim(),
        color,
        description: description.trim(),
        logoBase64: finalLogoBase64,
      };

      // 3. Save to Firestore
      if (houseToEdit) {
        await updateHouse(houseToEdit.id, payload);
        toast.success('House updated successfully.');
      } else {
        await addHouse(payload);
        toast.success('House added successfully.');
      }

      onSubmitComplete(); // Will trigger parent to close form/drawer
    } catch (error) {
      console.error('[EVM] House save error:', error);
      toast.error('Failed to save house. Check connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col h-full bg-surface-container-lowest font-sans">
      <div className="p-stack-lg border-b border-admin-border bg-[#FAFAFA]">
        <h3 className="font-serif text-admin-primary text-xl font-bold">
          {houseToEdit ? 'Edit House' : 'Add New House'}
        </h3>
      </div>

      <div className="p-stack-lg flex-1 overflow-y-auto">
        <form id="house-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
          
          {/* NAME */}
          <div className="flex flex-col gap-2">
            <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
              House Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Red House"
              className="w-full border border-admin-border bg-surface-container-lowest px-3 py-3 text-sm focus:outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary transition-shadow"
              disabled={submitting}
              required
            />
          </div>

          {/* COLOR */}
          <div className="flex flex-col gap-2">
            <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
              House Color *
            </label>
            <div className="flex items-center gap-2 border border-admin-border bg-surface-container-lowest p-1 focus-within:border-admin-primary focus-within:ring-1 focus-within:ring-admin-primary transition-shadow">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 p-0 border-0 cursor-pointer"
                disabled={submitting}
                required
              />
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="flex-1 border-0 bg-transparent px-2 py-1 font-mono text-sm focus:ring-0 outline-none uppercase"
                disabled={submitting}
                required
              />
            </div>
          </div>

          {/* LOGO */}
          <div className="flex flex-col gap-2">
            <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
              Logo / Emblem *
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-admin-primary bg-[#FFF8F6] p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-[#FFE9E2] transition-colors relative"
            >
              {logoPreview ? (
                <div className="flex flex-col items-center">
                  <img src={logoPreview} alt="Logo preview" className="w-16 h-16 object-contain mb-2" />
                  <p className="text-[11px] text-admin-primary font-bold uppercase tracking-widest">
                    Change Image
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <span className="text-[24px] mb-2 font-serif text-admin-primary">+</span>
                  <p className="text-sm font-bold text-admin-primary">Click to upload</p>
                  <p className="text-[11px] text-gray-500 mt-1 uppercase tracking-wider">
                    JPG, PNG, WEBP — Max 500KB
                  </p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg, image/png, image/webp"
              className="hidden"
              onChange={handleFileChange}
              disabled={submitting}
            />
          </div>

          {/* DESCRIPTION */}
          <div className="flex flex-col gap-2">
            <label className="text-admin-primary text-[10px] font-bold uppercase tracking-[0.15em]">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description..."
              rows={4}
              className="w-full border border-admin-border bg-surface-container-lowest px-3 py-3 text-sm focus:outline-none focus:border-admin-primary focus:ring-1 focus:ring-admin-primary transition-shadow resize-none"
              disabled={submitting}
            />
          </div>
        </form>
      </div>

      <div className="p-stack-lg border-t border-admin-border bg-[#FAFAFA] flex flex-col gap-3">
        <button
          type="submit"
          form="house-form"
          disabled={submitting}
          className="w-full h-[48px] bg-admin-primary text-white font-sans text-xs font-bold uppercase tracking-[0.15em] flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {submitting ? 'Saving...' : 'Save House'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="w-full text-center text-gray-500 hover:text-admin-primary text-xs font-bold uppercase tracking-[0.15em] transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
