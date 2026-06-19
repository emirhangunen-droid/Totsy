import AsyncStorage from "@react-native-async-storage/async-storage";

const READ_KEY = "totsy_read_notifications";
const DELETED_KEY = "totsy_deleted_notifications";

type NotificationState = {
  readIds: string[];
  deletedIds: string[];
};

async function readArray(key: string) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [] as string[];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [] as string[];
  }
}

async function writeArray(key: string, value: string[]) {
  await AsyncStorage.setItem(key, JSON.stringify(Array.from(new Set(value))));
}

export async function getNotificationState(): Promise<NotificationState> {
  const [readIds, deletedIds] = await Promise.all([readArray(READ_KEY), readArray(DELETED_KEY)]);
  return { readIds, deletedIds };
}

export async function markNotificationRead(id: string) {
  const current = await readArray(READ_KEY);
  if (current.includes(id)) return current;
  const next = [...current, id];
  await writeArray(READ_KEY, next);
  return next;
}

export async function markNotificationsRead(ids: string[]) {
  const current = await readArray(READ_KEY);
  const next = Array.from(new Set([...current, ...ids]));
  await writeArray(READ_KEY, next);
  return next;
}

export async function deleteNotificationLocally(id: string) {
  const current = await readArray(DELETED_KEY);
  if (current.includes(id)) return current;
  const next = [...current, id];
  await writeArray(DELETED_KEY, next);
  return next;
}

export async function clearNotificationsLocally(ids: string[]) {
  const current = await readArray(DELETED_KEY);
  const next = Array.from(new Set([...current, ...ids]));
  await writeArray(DELETED_KEY, next);
  return next;
}

export async function restoreNotificationLocally(id: string) {
  const current = await readArray(DELETED_KEY);
  const next = current.filter((item) => item !== id);
  await writeArray(DELETED_KEY, next);
  return next;
}
