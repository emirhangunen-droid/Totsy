import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

import { supabase } from "./supabase";

export type PickedImageAsset = ImagePicker.ImagePickerAsset;

function guessMimeType(extension: string) {
  switch (extension) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "heic":
      return "image/heic";
    case "jpeg":
    case "jpg":
    default:
      return "image/jpeg";
  }
}

export async function pickSingleImage() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.82,
    base64: true,
    selectionLimit: 1,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  return result.assets[0];
}

async function assetToUploadBody(asset: PickedImageAsset, mimeType: string) {
  if (Platform.OS === "web") {
    const file = (asset as PickedImageAsset & { file?: File }).file;
    if (file) return file;
  }

  if (asset.base64) {
    const response = await fetch(`data:${mimeType};base64,${asset.base64}`);
    return await response.arrayBuffer();
  }

  const response = await fetch(asset.uri);
  return await response.arrayBuffer();
}

export async function uploadProfileImage(options: {
  bucket?: string;
  folder: string;
  entityId: string;
  asset: PickedImageAsset;
}) {
  const bucket = options.bucket ?? "avatars";
  const extension =
    options.asset.fileName?.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = extension.replace(/[^a-z0-9]/gi, "") || "jpg";
  const mimeType = options.asset.mimeType || guessMimeType(safeExt);
  const path = `${options.folder}/${options.entityId}-${Date.now()}.${safeExt}`;
  const body = await assetToUploadBody(options.asset, mimeType);

  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    upsert: true,
    contentType: mimeType,
  });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}