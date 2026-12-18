import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useTurfManagement from "@hooks/owner/useTurfManagement";
import EditTurfForm from "./EditTurfForm";
import TurfCardSkeleton from "./TurfCardSkeleton";
import TurfCard from "./TurfCard";
import TurfPhotosModal from "./TurfPhotosModal";

const TurfManagement = () => {
  const navigate = useNavigate();
  const {
    turfs,
    isLoading,
    error,
    fetchTurfs,
    editTurf,
    deleteTurf,
    uploadTurfPhotos,
    setTurfCover,
    deleteTurfPhoto,
  } = useTurfManagement();
  const [editingTurf, setEditingTurf] = useState(null);
  const [photosTurfId, setPhotosTurfId] = useState(null);

  useEffect(() => {
    fetchTurfs();
    // Fetched once when the page mounts; fetchTurfs is recreated per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEdit = (turf) => {
    setEditingTurf(turf);
  };

  const handleDelete = async (turf) => {
    await deleteTurf(turf._id);
  };

  const handleSaveEdit = (updatedTurf, turfId) => {
    editTurf(updatedTurf, turfId);
    setEditingTurf(null);
  };

  const handleCancelEdit = () => {
    setEditingTurf(null);
  };

  const photosTurf = photosTurfId
    ? turfs.find((turf) => turf._id === photosTurfId) || null
    : null;

  if (error) {
    return <div className="text-error text-center mt-8">{error}</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8 text-center">Turf Management</h1>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, index) => (
            <div key={index} className="w-full">
              <TurfCardSkeleton />
            </div>
          ))}
        </div>
      ) : turfs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {turfs.map((turf) => (
            <div key={turf._id} className="w-full">
              {editingTurf && editingTurf._id === turf._id ? (
                <EditTurfForm
                  turf={editingTurf}
                  onSave={handleSaveEdit}
                  onCancel={handleCancelEdit}
                  turfId={turf._id}
                />
              ) : (
                <TurfCard
                  turf={turf}
                  onEdit={() => handleEdit(turf)}
                  onDelete={handleDelete}
                  onManagePhotos={() => setPhotosTurfId(turf._id)}
                  onPricing={() => navigate(`/owner/pricing?turf=${turf._id}`)}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center text-base-content/60 mt-8">
          No turfs available.
        </div>
      )}

      {photosTurf && (
        <TurfPhotosModal
          turf={photosTurf}
          onClose={() => setPhotosTurfId(null)}
          onUpload={uploadTurfPhotos}
          onSetCover={setTurfCover}
          onDelete={deleteTurfPhoto}
        />
      )}
    </div>
  );
};

export default TurfManagement;
