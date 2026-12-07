import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Check, ImagePlus, Loader2, Star, Trash2, Upload, X } from "lucide-react";

const MAX_BATCH = 10;

// The cover can also be part of `images`, so work from one de-duplicated list.
const collectPhotos = (turf) => {
  const photos = [];
  for (const url of [turf.image, ...(turf.images || [])]) {
    if (url && !photos.includes(url)) photos.push(url);
  }
  return photos;
};

const TurfPhotosModal = ({ turf, onClose, onUpload, onSetCover, onDelete }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [busyUrl, setBusyUrl] = useState(null);
  const [confirmUrl, setConfirmUrl] = useState(null);

  const photos = useMemo(() => collectPhotos(turf), [turf]);
  const cover = turf.image || photos[0];
  const count = photos.length;

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    if (files.length > MAX_BATCH) {
      toast.error(`You can upload up to ${MAX_BATCH} photos at a time.`);
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      await onUpload(turf._id, files);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSetCover = async (photo) => {
    setBusyUrl(photo);
    try {
      await onSetCover(turf._id, photo);
    } finally {
      setBusyUrl(null);
    }
  };

  const handleDelete = async (photo) => {
    setBusyUrl(photo);
    try {
      const ok = await onDelete(turf._id, photo);
      if (ok) setConfirmUrl(null);
    } finally {
      setBusyUrl(null);
    }
  };

  return (
    <div
      className="modal modal-open"
      role="dialog"
      aria-modal="true"
      aria-label={`Manage photos for ${turf.name}`}
    >
      <div className="modal-box w-11/12 max-w-3xl overflow-hidden p-0">
        <div className="flex items-start justify-between gap-4 border-b border-base-300 p-5">
          <div>
            <h3 className="text-lg font-bold">Photos</h3>
            <p className="text-sm opacity-70">{turf.name}</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-circle btn-sm"
            onClick={onClose}
            aria-label="Close photo manager"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-6 overflow-y-auto p-5">
          <section>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold">Cover photo</h4>
              <span className="badge badge-primary badge-sm">Shown on cards</span>
            </div>
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-200">
              {cover ? (
                <img
                  src={cover}
                  alt={`${turf.name} cover`}
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div className="flex h-56 items-center justify-center opacity-60">
                  No cover photo yet
                </div>
              )}
            </div>
          </section>

          <section>
            <h4 className="text-sm font-semibold">Gallery</h4>
            <p className="mt-1 text-xs opacity-70">
              Upload real photos of your venue. Players see these on the turf page.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={handleFiles}
            />

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <Upload size={16} /> Upload photos
                  </>
                )}
              </button>
              <span className="text-xs opacity-60">
                PNG, JPG or WebP · up to {MAX_BATCH} at a time
              </span>
            </div>
          </section>

          <section>
            {count > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo) => {
                  const isCover = photo === cover;
                  const busy = busyUrl === photo;
                  const confirming = confirmUrl === photo;

                  return (
                    <div
                      key={photo}
                      className={`overflow-hidden rounded-xl border bg-base-200 ${
                        isCover ? "border-primary" : "border-base-300"
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={photo}
                          alt={`${turf.name} gallery`}
                          className="h-32 w-full object-cover"
                        />
                        {isCover && (
                          <span className="badge badge-primary badge-sm absolute left-2 top-2 gap-1">
                            <Star size={11} /> Cover
                          </span>
                        )}
                      </div>

                      <div className="flex min-h-[2.5rem] items-center gap-1.5 p-2">
                        {isCover ? (
                          <span className="flex flex-1 items-center justify-center gap-1 text-xs font-semibold text-primary">
                            <Check size={13} /> Current cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-xs flex-1"
                            onClick={() => handleSetCover(photo)}
                            disabled={busy}
                          >
                            {busy ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <ImagePlus size={13} />
                            )}
                            Set cover
                          </button>
                        )}

                        {confirming ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-error btn-xs"
                              onClick={() => handleDelete(photo)}
                              disabled={busy}
                            >
                              {busy ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                "Delete"
                              )}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setConfirmUrl(null)}
                              disabled={busy}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => setConfirmUrl(photo)}
                            disabled={busy || count <= 1}
                            title={
                              count <= 1
                                ? "A turf needs at least one photo"
                                : "Delete photo"
                            }
                            aria-label="Delete photo"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm opacity-60">
                No photos yet. Upload the first one above.
              </p>
            )}
          </section>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-base-300 bg-base-200/60 px-5 py-3">
          <p className="text-xs opacity-60">
            {count} photo{count === 1 ? "" : "s"}
          </p>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>

      <div
        className="modal-backdrop bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
    </div>
  );
};

export default TurfPhotosModal;
