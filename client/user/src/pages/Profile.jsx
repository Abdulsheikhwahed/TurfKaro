import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  Camera,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import axiosInstance from "../hooks/useAxiosInstance";
import { setUser } from "../redux/slices/authSlice";
import Avatar from "../components/common/Avatar";
import Footer from "../components/layout/Footer";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

const inputClass =
  "w-full rounded-xl border border-tk-border bg-tk-surface-2 px-3.5 py-2.5 text-sm text-tk-text outline-none transition placeholder:text-tk-muted focus:border-tk-accent focus:ring-1 focus:ring-tk-accent disabled:cursor-not-allowed disabled:opacity-60";

const contactSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .required("Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be at most 60 characters")
    .matches(/[A-Za-z]/, "Name must contain letters"),
  phone: yup
    .string()
    .trim()
    .matches(/^$|^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number"),
});

const passwordSchema = yup.object().shape({
  currentPassword: yup.string().required("Enter your current password"),
  newPassword: yup
    .string()
    .required("Enter a new password")
    .min(8, "Use at least 8 characters")
    .notOneOf(
      [yup.ref("currentPassword")],
      "New password must be different from the current password"
    ),
  confirmPassword: yup
    .string()
    .required("Confirm your new password")
    .oneOf([yup.ref("newPassword")], "Passwords do not match"),
});

const formatMemberSince = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      return true;
    } catch {
      return false;
    }
  }
};

const Profile = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [loading, setLoading] = useState(!user);
  const [preview, setPreview] = useState(null);
  const previewUrlRef = useRef(null);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [removing, setRemoving] = useState(false);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const displayName = user?.name || "Player";
  const profileId = user?.profileId || "";
  const displayAvatar = preview || user?.avatar || "";
  const busy = uploading || removing;

  // Contact form
  const {
    register: registerContact,
    handleSubmit: handleContactSubmit,
    reset: resetContact,
    formState: { errors: contactErrors, isSubmitting: savingContact },
  } = useForm({
    resolver: yupResolver(contactSchema),
    defaultValues: { name: "", phone: "" },
  });

  // Password form
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: savingPassword },
  } = useForm({
    resolver: yupResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  // Refresh the profile on mount so stale persisted data gets corrected.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axiosInstance.get("/api/user/profile");
        if (!cancelled && data?.user) dispatch(setUser(data.user));
      } catch {
        // 401s are handled by the axios interceptor.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    resetContact({ name: user?.name || "", phone: user?.phone || "" });
  }, [user?.name, user?.phone, resetContact]);

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  const onSaveContact = async (values) => {
    try {
      const { data } = await axiosInstance.patch("/api/user/profile", {
        name: values.name.trim(),
        phone: values.phone.trim(),
      });
      if (data?.user) dispatch(setUser(data.user));
      toast.success(data?.message || "Profile updated successfully");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not update your profile"
      );
    }
  };

  const onUpdatePassword = async (values) => {
    try {
      const { data } = await axiosInstance.put("/api/user/profile/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success(data?.message || "Password updated successfully");
      resetPassword({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not update your password"
      );
    }
  };

  const handleAvatarSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!AVATAR_TYPES.includes(file.type)) {
      toast.error("Use a JPEG, PNG, WebP, or AVIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const localUrl = URL.createObjectURL(file);
    previewUrlRef.current = localUrl;
    setPreview(localUrl);
    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const { data } = await axiosInstance.post(
        "/api/user/profile/avatar",
        formData,
        {
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
            }
          },
        }
      );
      if (data?.user) dispatch(setUser(data.user));
      toast.success(data?.message || "Profile photo updated");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not upload your photo"
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
      URL.revokeObjectURL(localUrl);
      previewUrlRef.current = null;
      setPreview(null);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemoving(true);
    try {
      const { data } = await axiosInstance.delete("/api/user/profile/avatar");
      if (data?.user) dispatch(setUser(data.user));
      toast.success(data?.message || "Profile photo removed");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not remove your photo"
      );
    } finally {
      setRemoving(false);
    }
  };

  const handleCopyId = async () => {
    if (!profileId) return;
    const copied = await copyText(profileId);
    if (copied) toast.success(`Copied ID: ${profileId}`);
    else toast.error("Could not copy the ID");
  };

  if (!user && loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-4 font-ui text-tk-text sm:px-6">
        <div className="h-9 w-60 animate-pulse rounded-lg bg-tk-surface-2" />
        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-2xl bg-tk-surface-2 lg:col-span-4" />
          <div className="h-80 animate-pulse rounded-2xl bg-tk-surface-2 lg:col-span-8" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col font-ui text-tk-text">
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-2 sm:px-6">
        {/* Page header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Profile Settings
            </h1>
            <p className="mt-1 text-sm text-tk-muted">
              Manage your TurfKaro identity, contact details, and account
              security.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-tk-accent-15 px-3 py-1.5 font-mono text-xs font-semibold text-tk-accent">
              <ShieldCheck size={15} />
              Account Active
            </span>
            <span className="text-xs text-tk-muted">
              Member since {formatMemberSince(user?.memberSince)}
            </span>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN */}
          <aside className="flex flex-col gap-5 lg:col-span-4">
            {/* Avatar card */}
            <section
              aria-label="Profile avatar"
              className="flex flex-col items-center gap-4 rounded-2xl border border-tk-border bg-tk-surface p-6 text-center"
            >
              <div className="relative">
                <Avatar
                  src={displayAvatar}
                  name={displayName}
                  className="h-28 w-28 border-2 border-tk-accent text-3xl"
                />
                <label
                  htmlFor="avatar-upload"
                  title="Upload new avatar"
                  className={`absolute -bottom-0.5 -right-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-tk-surface bg-tk-accent text-tk-on-accent shadow-md transition hover:brightness-95 ${
                    busy ? "pointer-events-none opacity-60" : "cursor-pointer"
                  }`}
                >
                  <Camera size={17} />
                  <input
                    ref={fileInputRef}
                    id="avatar-upload"
                    type="file"
                    accept={AVATAR_TYPES.join(",")}
                    className="hidden"
                    onChange={handleAvatarSelect}
                    disabled={busy}
                  />
                </label>
              </div>

              <div>
                <h2 className="font-display text-xl font-semibold">
                  {displayName}
                </h2>
                <p className="text-sm text-tk-muted">TurfKaro Player</p>
              </div>

              {uploading && (
                <div className="w-full">
                  <div className="h-2 overflow-hidden rounded-full bg-tk-surface-2">
                    <div
                      className="h-full rounded-full bg-tk-accent transition-all"
                      style={{ width: `${Math.max(8, uploadProgress)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-tk-muted">
                    Uploading… {uploadProgress}%
                  </p>
                </div>
              )}

              <div className="flex w-full flex-col gap-2 border-t border-tk-border pt-4">
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-xs font-semibold transition hover:border-tk-accent disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    {user?.avatar ? "Change Photo" : "Upload Photo"}
                  </button>
                  {user?.avatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-full border border-tk-border px-4 py-2 text-xs font-semibold text-tk-muted transition hover:border-red-500 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {removing ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-tk-muted">
                  JPEG, PNG, WebP or AVIF · up to 5 MB
                </p>
              </div>
            </section>

            {/* Permanent ID card */}
            <section
              aria-label="Permanent TurfKaro ID"
              className="flex flex-col gap-2.5 rounded-2xl border border-tk-border bg-tk-surface p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Lock size={17} className="text-tk-accent" />
                  <h2 className="text-base font-semibold">Unique Player ID</h2>
                </div>
                <span className="rounded-full bg-tk-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-tk-muted">
                  Immutable
                </span>
              </div>

              <div className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={profileId || "—"}
                  aria-label="Permanent unique player ID"
                  className="w-full flex-1 select-all rounded-xl border border-tk-border bg-tk-surface-2 px-3.5 py-2.5 font-mono text-sm font-semibold tracking-wide text-tk-text outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyId}
                  disabled={!profileId}
                  aria-label="Copy unique ID"
                  title="Copy unique ID"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tk-border bg-tk-surface transition hover:border-tk-accent disabled:opacity-50"
                >
                  <Copy size={17} />
                </button>
              </div>

              <p className="text-sm leading-relaxed text-tk-muted">
                Auto-generated for booking passes and arena check-ins. This ID is
                permanent and cannot be edited.
              </p>
            </section>
          </aside>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            {/* Contact info */}
            <section
              aria-label="Contact details"
              className="rounded-2xl border border-tk-border bg-tk-surface p-5 sm:p-7"
            >
              <div className="border-b border-tk-border pb-4">
                <h2 className="font-display text-xl font-semibold sm:text-2xl">
                  Contact Information
                </h2>
                <p className="mt-1 text-sm text-tk-muted">
                  Update your display name and mobile number for booking alerts.
                </p>
              </div>

              <form
                onSubmit={handleContactSubmit(onSaveContact)}
                className="mt-5 flex flex-col gap-4"
                noValidate
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="profile-name" className="text-sm font-semibold">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    autoComplete="name"
                    className={inputClass}
                    {...registerContact("name")}
                  />
                  {contactErrors.name && (
                    <p className="text-xs text-error">
                      {contactErrors.name.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="profile-email"
                        className="text-sm font-semibold"
                      >
                        Email Address
                      </label>
                      <span className="text-[11px] font-medium text-tk-muted">
                        Read-only
                      </span>
                    </div>
                    <input
                      id="profile-email"
                      type="email"
                      value={user?.email || ""}
                      readOnly
                      aria-readonly="true"
                      className={`${inputClass} cursor-not-allowed opacity-70`}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="profile-phone"
                        className="text-sm font-semibold"
                      >
                        Phone Number
                      </label>
                      <span className="text-[11px] font-medium text-tk-muted">
                        Optional
                      </span>
                    </div>
                    <input
                      id="profile-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 98450 12345"
                      className={`${inputClass} font-mono`}
                      {...registerContact("phone")}
                    />
                    {contactErrors.phone && (
                      <p className="text-xs text-error">
                        {contactErrors.phone.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingContact}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-tk-accent px-5 py-2.5 text-sm font-semibold text-tk-on-accent transition hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingContact ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    Save Contact Details
                  </button>
                </div>
              </form>
            </section>

            {/* Password */}
            <section
              aria-label="Change password"
              className="rounded-2xl border border-tk-border bg-tk-surface p-5 sm:p-7"
            >
              <div className="border-b border-tk-border pb-4">
                <h2 className="font-display text-xl font-semibold sm:text-2xl">
                  Change Password
                </h2>
                <p className="mt-1 text-sm text-tk-muted">
                  Use at least 8 characters with a mix of letters, numbers, and
                  symbols.
                </p>
              </div>

              <form
                onSubmit={handlePasswordSubmit(onUpdatePassword)}
                className="mt-5 flex flex-col gap-4"
                noValidate
              >
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="profile-current-password"
                    className="text-sm font-semibold"
                  >
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      id="profile-current-password"
                      type={showCurrent ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter current password"
                      className={`${inputClass} pr-11`}
                      {...registerPassword("currentPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((v) => !v)}
                      aria-label={
                        showCurrent
                          ? "Hide current password"
                          : "Show current password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-tk-muted transition hover:text-tk-text"
                    >
                      {showCurrent ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {passwordErrors.currentPassword && (
                    <p className="text-xs text-error">
                      {passwordErrors.currentPassword.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="profile-new-password"
                      className="text-sm font-semibold"
                    >
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="profile-new-password"
                        type={showNew ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Minimum 8 characters"
                        className={`${inputClass} pr-11`}
                        {...registerPassword("newPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew((v) => !v)}
                        aria-label={
                          showNew ? "Hide new password" : "Show new password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-tk-muted transition hover:text-tk-text"
                      >
                        {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                    {passwordErrors.newPassword && (
                      <p className="text-xs text-error">
                        {passwordErrors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="profile-confirm-password"
                      className="text-sm font-semibold"
                    >
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        id="profile-confirm-password"
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        className={`${inputClass} pr-11`}
                        {...registerPassword("confirmPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        aria-label={
                          showConfirm
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-tk-muted transition hover:text-tk-text"
                      >
                        {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                    {passwordErrors.confirmPassword && (
                      <p className="text-xs text-error">
                        {passwordErrors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="bg-tk-accent-15 inline-flex items-center justify-center gap-1.5 rounded-full border border-tk-accent px-5 py-2.5 text-sm font-semibold text-tk-accent transition hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingPassword ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <KeyRound size={16} />
                    )}
                    Update Password
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Profile;
