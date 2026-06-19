import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase } from "./supabase";

export type CustomerRecord = {
  id: string;
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  email?: string | null;
  gender?: string | null;
  birth_date?: string | null;
  member_code?: string | null;
  profile_image_url?: string | null;
  avatar_url?: string | null;
  photo_url?: string | null;
  image_url?: string | null;
  consent_approved?: boolean | null;
  consent_approved_at?: string | null;
  consent_version?: string | null;
  deletion_requested_at?: string | null;
  deletion_status?: string | null;
};

export type ChildRecord = {
  id: string;
  customer_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  member_code?: string | null;
  age_label?: string | null;
  birth_date?: string | null;
  status?: string | null;
  gender?: string | null;
  profile_image_url?: string | null;
  avatar_url?: string | null;
  photo_url?: string | null;
  image_url?: string | null;
  created_at?: string | null;
  created_by_type?: string | null;
};

export type ActiveSessionRecord = {
  id: string;
  customer_id?: string | null;
  child_id?: string | null;
  child_name?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  status?: string | null;
  remaining_ms_when_paused?: number | null;
  paused_at?: string | null;
  payment_status?: string | null;
};

export type AppSafetySettings = {
  privacy_policy_url?: string | null;
  terms_url?: string | null;
  consent_version?: string | null;
  consent_text?: string | null;
  support_phone?: string | null;
  support_email?: string | null;
  account_deletion_url?: string | null;
  session_warning_title?: string | null;
  session_warning_body?: string | null;
  session_end_title?: string | null;
  session_end_body?: string | null;
};

export function normalizePhoneNumber(value?: string | null) {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) return `+90${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+90${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("90")) return `+${digits}`;
  if ((value || "").trim().startsWith("+")) return (value || "").trim();
  return `+${digits}`;
}

function generateCustomerMemberCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TTSY-${num}`;
}

function generateChildMemberCode() {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `COCUK-${num}`;
}

async function createUniqueCustomerMemberCode() {
  for (let index = 0; index < 25; index += 1) {
    const memberCode = generateCustomerMemberCode();
    const { data, error } = await supabase
      .from("customers")
      .select("id")
      .eq("member_code", memberCode)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return memberCode;
  }

  throw new Error("Üye kodu oluşturulamadı. Lütfen tekrar dene.");
}

export async function createUniqueChildMemberCode() {
  for (let index = 0; index < 25; index += 1) {
    const memberCode = generateChildMemberCode();
    const { data, error } = await supabase
      .from("children")
      .select("id")
      .eq("member_code", memberCode)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return memberCode;
  }

  throw new Error("Çocuk kodu oluşturulamadı. Lütfen tekrar dene.");
}

async function ensureCustomerMemberCode(customer: CustomerRecord) {
  if (customer.member_code) return customer;

  const memberCode = await createUniqueCustomerMemberCode();
  const { data, error } = await supabase
    .from("customers")
    .update({ member_code: memberCode })
    .eq("id", customer.id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as CustomerRecord;
}

async function ensureChildMemberCode(child: ChildRecord) {
  if (child.member_code) return child;

  const memberCode = await createUniqueChildMemberCode();
  const { data, error } = await supabase
    .from("children")
    .update({ member_code: memberCode })
    .eq("id", child.id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as ChildRecord;
}

function normalizeEntityStatus(value?: string | null) {
  return (value || "active").trim().toLocaleLowerCase("tr-TR");
}

function isVisibleChild(child: ChildRecord) {
  const status = normalizeEntityStatus(child.status);
  return status !== "inactive" && status !== "deleted" && status !== "passive";
}

function getPausedRemainingMs(session: ActiveSessionRecord) {
  if (typeof session.remaining_ms_when_paused === "number") {
    return Math.max(session.remaining_ms_when_paused, 0);
  }

  if (session.end_time && session.paused_at) {
    return Math.max(
      new Date(session.end_time).getTime() - new Date(session.paused_at).getTime(),
      0
    );
  }

  return 0;
}

function hasSessionRemaining(
  session: ActiveSessionRecord,
  referenceTime = Date.now()
) {
  const status = normalizeEntityStatus(session.status);

  if (status === "paused") {
    return getPausedRemainingMs(session) > 0;
  }

  if (session.end_time) {
    const endTime = new Date(session.end_time).getTime();
    if (!Number.isNaN(endTime)) {
      return endTime > referenceTime;
    }
  }

  return status === "active";
}

export async function storeCustomerPhone(phone: string) {
  const normalized = normalizePhoneNumber(phone) || phone;
  await AsyncStorage.setItem("customerPhone", normalized);
  return normalized;
}

export async function clearStoredCustomerPhone() {
  await AsyncStorage.removeItem("customerPhone");
}

export async function getStoredCustomerPhone() {
  const phone = await AsyncStorage.getItem("customerPhone");
  return normalizePhoneNumber(phone) || phone?.trim() || null;
}

export async function getAppSafetySettings() {
  const { data, error } = await supabase
    .from("business_settings")
    .select(
      "privacy_policy_url, terms_url, consent_version, consent_text, support_phone, support_email, account_deletion_url, session_warning_title, session_warning_body, session_end_title, session_end_body"
    )
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data || {}) as AppSafetySettings;
}

export async function updateCustomerConsent(
  customerId: string,
  consentVersion?: string | null
) {
  const payload = {
    consent_approved: true,
    consent_approved_at: new Date().toISOString(),
    consent_version: consentVersion || "v1",
  };

  const { data, error } = await supabase
    .from("customers")
    .update(payload)
    .eq("id", customerId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as CustomerRecord;
}

export async function requestCustomerDeletion(customerId: string) {
  const payload = {
    deletion_requested_at: new Date().toISOString(),
    deletion_status: "requested",
  };

  const { data, error } = await supabase
    .from("customers")
    .update(payload)
    .eq("id", customerId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as CustomerRecord;
}

export function getProfileImage(
  profile?:
    | {
        profile_image_url?: string | null;
        avatar_url?: string | null;
        photo_url?: string | null;
        image_url?: string | null;
      }
    | null
) {
  return (
    profile?.profile_image_url ||
    profile?.avatar_url ||
    profile?.photo_url ||
    profile?.image_url ||
    null
  );
}

export function formatCustomerName(customer?: CustomerRecord | null) {
  if (!customer) return "Totsy Üyesi";
  const nameParts = [customer.first_name, customer.last_name].filter(Boolean);
  if (nameParts.length > 0) return nameParts.join(" ").trim();
  if (customer.name?.trim()) return customer.name.trim();
  return customer.phone?.trim() || "Totsy Üyesi";
}

export function hasCompletedCustomerProfile(customer?: CustomerRecord | null) {
  if (!customer) return false;
  return Boolean(customer.first_name?.trim() || customer.name?.trim());
}

export function formatChildName(child?: ChildRecord | null) {
  if (!child) return "";
  return [child.first_name, child.last_name].filter(Boolean).join(" ").trim();
}

export async function getCurrentCustomer(phoneOverride?: string | null) {
  const phone = normalizePhoneNumber(phoneOverride) ?? (await getStoredCustomerPhone());
  if (!phone) return null;

  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("phone", phone)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return ensureCustomerMemberCode(data as CustomerRecord);
}

export async function getOrCreateCustomerByPhone(phoneValue: string) {
  const phone = normalizePhoneNumber(phoneValue);
  if (!phone) throw new Error("Geçerli bir telefon numarası bulunamadı.");

  const existingCustomer = await getCurrentCustomer(phone);
  if (existingCustomer) {
    await storeCustomerPhone(existingCustomer.phone || phone);
    return existingCustomer;
  }

  const memberCode = await createUniqueCustomerMemberCode();
  const { data, error } = await supabase
    .from("customers")
    .insert({
      phone,
      name: null,
      first_name: null,
      last_name: null,
      member_code: memberCode,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  await storeCustomerPhone(phone);
  return data as CustomerRecord;
}

export async function getCustomerChildren(customerId: string) {
  const { data, error } = await supabase
    .from("children")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = ((data as ChildRecord[]) ?? []).filter(isVisibleChild);
  const ensured = await Promise.all(rows.map((row) => ensureChildMemberCode(row)));
  return ensured;
}

export async function getCustomerActiveSessions(customerId: string) {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      "id, customer_id, child_id, child_name, start_time, end_time, status, remaining_ms_when_paused, paused_at, payment_status"
    )
    .eq("customer_id", customerId)
    .in("status", ["active", "paused"])
    .order("start_time", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = (data as ActiveSessionRecord[]) ?? [];
  const visibleRows = rows.filter((session) => hasSessionRemaining(session, Date.now()));
  const uniqueByChild = new Set<string>();

  return visibleRows.filter((session) => {
    const sessionKey = session.child_id || session.id;
    if (uniqueByChild.has(sessionKey)) return false;
    uniqueByChild.add(sessionKey);
    return true;
  });
}