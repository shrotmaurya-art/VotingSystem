import { useState } from 'react';
import toast from 'react-hot-toast';
import { useHouses } from '../../../hooks/useHouses';
import { deleteHouse } from '../../../services/firebase/houses';
import HouseForm from '../../components/HouseForm';
import type { House } from '../../../types/index';

export default function HouseList() {
  const { houses, loading, error } = useHouses();
  const [houseToEdit, setHouseToEdit] = useState<House | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleAddClick = () => {
    setHouseToEdit(null);
    setIsDrawerOpen(true);
  };

  const handleEditClick = (house: House) => {
    setHouseToEdit(house);
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    setHouseToEdit(null);
  };

  const handleDelete = async (house: House) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${house.name}?`
    );
    if (!confirmDelete) return;

    setDeletingId(house.id);
    try {
      await deleteHouse(house.id);
      toast.success(`${house.name} deleted successfully.`);
    } catch (err) {
      if (err instanceof Error) {
        toast.error(err.message); // Surfaces the candidate count error
      } else {
        toast.error('Failed to delete house.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex h-screen bg-admin-background font-sans overflow-hidden">
      
      {/* ── Main Content Area ───────────────────────────────────── */}
      <main className="flex-1 flex flex-col p-8 overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-admin-primary mb-1">
              Houses
            </h2>
            <p className="text-gray-500 text-sm">
              Manage election houses and groups
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="bg-admin-primary text-white px-6 h-[44px] flex items-center justify-center font-bold text-xs uppercase tracking-[0.15em] hover:opacity-90 transition-opacity"
          >
            Add House
          </button>
        </div>
        
        {/* Divider line */}
        <div className="w-full h-1 bg-admin-primary mb-8" />

        {/* Loading / Error / Table */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-admin-primary border-t-transparent animate-spin" />
          </div>
        ) : error ? (
          <div className="p-4 border border-admin-secondary bg-orange-50 text-admin-secondary text-sm font-semibold">
            ⚠ Failed to load houses.
          </div>
        ) : houses.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-admin-border bg-white p-12">
            <p className="text-admin-primary font-bold text-lg mb-2">No houses yet</p>
            <p className="text-gray-400 text-sm">Add your first house to get started.</p>
          </div>
        ) : (
          <div className="bg-white border border-admin-border w-full shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-admin-primary text-white border-b border-admin-border">
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold w-[40px]">#</th>
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold w-[120px]">Color</th>
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold w-[100px]">Logo</th>
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold w-[250px]">House Name</th>
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold">Description</th>
                  <th className="py-3 px-4 text-[10px] tracking-widest uppercase font-bold w-[180px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm text-admin-primary">
                {houses.map((house, index) => (
                  <tr
                    key={house.id}
                    className="border-b border-admin-border hover:bg-[#FFF8E7] transition-colors group"
                  >
                    <td className="py-4 px-4 font-bold text-gray-400">{index + 1}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 border border-admin-border"
                          style={{ backgroundColor: house.color }}
                        />
                        <span className="font-mono text-xs uppercase text-gray-500">
                          {house.color}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <img
                        src={house.logoBase64}
                        alt={`${house.name} logo`}
                        className="w-8 h-8 object-contain"
                      />
                    </td>
                    <td className="py-4 px-4 font-bold">{house.name}</td>
                    <td className="py-4 px-4 text-gray-500 truncate max-w-[200px]">
                      {house.description || '—'}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEditClick(house)}
                          className="px-3 py-1 border border-admin-primary text-admin-primary text-[10px] font-bold uppercase tracking-widest hover:bg-admin-primary hover:text-white transition-colors disabled:opacity-50"
                          disabled={deletingId === house.id}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(house)}
                          className="px-3 py-1 border border-admin-secondary text-admin-secondary text-[10px] font-bold uppercase tracking-widest hover:bg-admin-secondary hover:text-white transition-colors disabled:opacity-50"
                          disabled={deletingId === house.id}
                        >
                          {deletingId === house.id ? '...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* ── Right Drawer (Add/Edit) ──────────────────────────────── */}
      {isDrawerOpen && (
        <aside className="w-[400px] shrink-0 border-l border-admin-border bg-white flex flex-col shadow-sm">
          <HouseForm
            houseToEdit={houseToEdit}
            onSubmitComplete={handleDrawerClose}
            onCancel={handleDrawerClose}
          />
        </aside>
      )}
    </div>
  );
}
