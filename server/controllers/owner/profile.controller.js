import * as argon2 from "argon2";
import chalk from "chalk";
import Owner from "../../models/owner.model.js";
import {
  normalizeName,
  normalizePhone,
  isValidName,
  isValidPhone,
  toPublicOwner,
} from "../../utils/profile.js";
import {
  uploadAvatarBuffer,
  destroyCloudinaryAsset,
} from "../../utils/cloudinary.js";
import { emitOwnerChanged } from "../../realtime/index.js";

const avatarFolderFor = (role) =>
  role === "admin"
    ? "TurfKaro/avatars/admins"
    : "TurfKaro/avatars/owners";

export const getProfile = async (req, res) => {
  try {
    const owner = await Owner.findById(req.owner.id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }
    return res.status(200).json({ success: true, user: toPublicOwner(owner) });
  } catch (err) {
    console.log(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const name = normalizeName(req.body.name);
    const phone = normalizePhone(req.body.phone);

    if (!isValidName(name)) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 60 characters",
      });
    }
    if (!isValidPhone(phone)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid phone number" });
    }

    const owner = await Owner.findById(req.owner.id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }

    owner.name = name;
    owner.phone = phone;
    await owner.save();
    emitOwnerChanged({ ownerId: owner._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: toPublicOwner(owner),
    });
  } catch (err) {
    console.log(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    const owner = await Owner.findById(req.owner.id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }

    const isCorrect = await argon2.verify(owner.password, currentPassword);
    if (!isCorrect) {
      return res
        .status(400)
        .json({ success: false, message: "Current password is incorrect" });
    }

    owner.password = await argon2.hash(newPassword);
    await owner.save();

    return res
      .status(200)
      .json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    console.log(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Choose an image to upload." });
    }

    const owner = await Owner.findById(req.owner.id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }

    const uploaded = await uploadAvatarBuffer(
      req.file.buffer,
      avatarFolderFor(owner.role)
    );
    const oldPublicId = owner.avatarPublicId;

    owner.avatar = uploaded.secure_url;
    owner.avatarPublicId = uploaded.public_id;
    await owner.save();

    if (oldPublicId) await destroyCloudinaryAsset(oldPublicId);
    emitOwnerChanged({ ownerId: owner._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile photo updated",
      user: toPublicOwner(owner),
    });
  } catch (err) {
    console.error("Avatar upload failed:", err);
    return res.status(500).json({
      success: false,
      message: "Could not upload image. Please try again.",
    });
  }
};

export const removeAvatar = async (req, res) => {
  try {
    const owner = await Owner.findById(req.owner.id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }

    const oldPublicId = owner.avatarPublicId;
    owner.avatar = "";
    owner.avatarPublicId = "";
    await owner.save();

    if (oldPublicId) await destroyCloudinaryAsset(oldPublicId);
    emitOwnerChanged({ ownerId: owner._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile photo removed",
      user: toPublicOwner(owner),
    });
  } catch (err) {
    console.log(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};
