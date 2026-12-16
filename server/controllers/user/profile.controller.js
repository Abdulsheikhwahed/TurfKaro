import * as argon2 from "argon2";
import chalk from "chalk";
import User from "../../models/user.model.js";
import {
  normalizeName,
  normalizePhone,
  isValidName,
  isValidPhone,
  toPublicUser,
} from "../../utils/profile.js";
import {
  uploadAvatarBuffer,
  destroyCloudinaryAsset,
} from "../../utils/cloudinary.js";
import { emitUserChanged } from "../../realtime/index.js";

const AVATAR_FOLDER = "TurfKaro/avatars/users";

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.user);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, user: toPublicUser(user) });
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
    if (phone && !isValidPhone(phone)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid phone number" });
    }

    const user = await User.findById(req.user.user);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    user.name = name;
    user.phone = phone;
    await user.save();
    emitUserChanged({ userId: user._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: toPublicUser(user),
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

    const user = await User.findById(req.user.user);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const isCorrect = await argon2.verify(user.password, currentPassword);
    if (!isCorrect) {
      return res
        .status(400)
        .json({ success: false, message: "Current password is incorrect" });
    }

    user.password = await argon2.hash(newPassword);
    await user.save();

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

    const user = await User.findById(req.user.user);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const uploaded = await uploadAvatarBuffer(req.file.buffer, AVATAR_FOLDER);
    const oldPublicId = user.avatarPublicId;

    user.avatar = uploaded.secure_url;
    user.avatarPublicId = uploaded.public_id;
    await user.save();

    if (oldPublicId) await destroyCloudinaryAsset(oldPublicId);
    emitUserChanged({ userId: user._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile photo updated",
      user: toPublicUser(user),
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
    const user = await User.findById(req.user.user);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const oldPublicId = user.avatarPublicId;
    user.avatar = "";
    user.avatarPublicId = "";
    await user.save();

    if (oldPublicId) await destroyCloudinaryAsset(oldPublicId);
    emitUserChanged({ userId: user._id, action: "updated" });

    return res.status(200).json({
      success: true,
      message: "Profile photo removed",
      user: toPublicUser(user),
    });
  } catch (err) {
    console.log(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};
