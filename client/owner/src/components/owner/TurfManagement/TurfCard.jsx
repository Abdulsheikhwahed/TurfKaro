import { useState } from "react";
import { Edit2, Trash2, Clock, MapPin, Tag, Star, Images, IndianRupee } from "lucide-react";

const TurfCard = ({ turf, onEdit, onDelete, onManagePhotos, onPricing }) => {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(turf);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl h-full">
      <figure className="px-4 pt-4">
        <img
          src={turf.image}
          alt={turf.name}
          className="rounded-xl object-cover w-full h-48"
        />
      </figure>
      <div className="card-body p-4">
        <div className="flex justify-between items-center">
          <h2 className="card-title text-lg">{turf.name}</h2>
          <div className="flex items-center">
            <Star size={16} className="text-warning mr-1" />
            <span className="text-sm font-semibold">
              {turf.avgRating ? turf.avgRating.toFixed(1) : "N/A"}
            </span>
          </div>
        </div>
        <p className="text-sm">{turf.description}</p>
        <div className="flex items-center mt-2 text-sm">
          <MapPin size={14} className="mr-2" />
          <span>{turf.location}</span>
        </div>
        <div className="flex items-center mt-2 text-sm">
          <Tag size={14} className="mr-2" />
          <span>
            {turf.priceFrom != null && turf.priceTo != null && turf.priceFrom !== turf.priceTo
              ? `₹${turf.priceFrom}–₹${turf.priceTo}/hour`
              : `₹${turf.pricePerHour}/hour`}
          </span>
        </div>
        <div className="flex items-center mt-2 text-sm">
          <Clock size={14} className="mr-2" />
          <span>
            {turf.openTime} - {turf.closeTime}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(turf.sportTypes || []).map((sport, index) => (
            <div key={`${sport}-${index}`} className="badge badge-accent mt-2">
              {sport}
            </div>
          ))}
        </div>
        <div className="card-actions mt-4 flex-wrap justify-end">
          {onDelete && (
            <button
              className="btn btn-error btn-outline btn-sm"
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={14} className="mr-1" /> Delete
            </button>
          )}
          {onPricing && (
            <button
              className="btn btn-secondary btn-outline btn-sm"
              onClick={() => onPricing(turf)}
            >
              <IndianRupee size={14} className="mr-1" /> Pricing
            </button>
          )}
          {onManagePhotos && (
            <button
              className="btn btn-secondary btn-outline btn-sm"
              onClick={() => onManagePhotos(turf)}
            >
              <Images size={14} className="mr-1" /> Photos
            </button>
          )}
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onEdit(turf)}
          >
            <Edit2 size={14} className="mr-1" /> Edit
          </button>
        </div>
      </div>

      {confirming && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Delete {turf.name}?</h3>
            <p className="py-4">
              This removes the turf, its photo and its reviews. It can&#39;t be
              undone.
            </p>
            <div className="modal-action">
              <button
                className="btn"
                onClick={() => setConfirming(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="btn btn-error"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TurfCard;
