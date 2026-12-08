export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/$/, "");
export const PUBLIC_WEB_URL = (process.env.NEXT_PUBLIC_PUBLIC_WEB_URL || "http://localhost:3000").replace(/\/$/, "");

const TOKEN_KEY = "qrcan_admin_token";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAdminToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 || res.status === 403) {
    clearAdminToken();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new Error("Sesión expirada o sin permisos de administrador.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export interface AdminOverview {
  total_tags: number;
  active_tags: number;
  unclaimed_tags: number;
  disabled_tags: number;
  total_pets: number;
  lost_pets: number;
  total_sightings: number;
  recent_sightings: SightingItem[];
}

export interface QRTagItem {
  id: string;
  code: string;
  status: "unclaimed" | "active" | "disabled";
  public_url: string;
  pet_name?: string;
  pet_species?: string;
  is_lost?: boolean;
  created_at: string;
}

export interface PetItem {
  id: string;
  qr_tag_id: string;
  qr_code: string;
  public_url: string;
  name: string;
  surname: string;
  species: "dog" | "cat";
  breed: string;
  age: string;
  notes: string;
  medical_info: string;
  photo_url: string;
  is_lost: boolean;
  last_seen_location: string;
  contact_phone: string;
  whatsapp: string;
  alt_contact_name: string;
  alt_contact_phone: string;
  owner_first_name: string;
  owner_last_name: string;
  owner_email: string;
  owner_address: string;
  owner_city: string;
  owner_province: string;
  created_at: string;
}

export interface ShippingSettings {
  pack_price_ars: number;
  local_origin_city: string;
  local_origin_lat: number;
  local_origin_lng: number;
  local_max_km: number;
  local_base_fee_ars: number;
  local_per_km_fee_ars: number;
  national_flat_fee_ars: number;
  free_shipping_min_ars: number;
  second_pack_discount_pct: number;
}

export interface AdminOrderItem {
  id: string;
  qr_code: string;
  quantity_tags: number;
  unit_price_ars: number;
  pet_name: string;
  pet_surname: string;
  pet_species: string;
  pet_breed: string;
  tag_style: string;
  tag_size_mm: number;
  tag_frame_color: string;
  tag_qr_color: string;
  back_name: string;
  back_phone: string;
}

export interface AdminOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_province: string;
  shipping_postal_code: string;
  shipping_notes: string;
  shipping_method: string;
  distance_km: number;
  subtotal_ars: number;
  discount_ars: number;
  shipping_ars: number;
  total_ars: number;
  status: string;
  mp_status: string;
  tracking_code: string;
  tracking_carrier: string;
  items: AdminOrderItem[];
  created_at: string;
}

export interface StorageFileItem {
  name: string;
  url: string;
  size: number;
  created_at: string;
}

export interface StorageOverview {
  provider: "supabase" | "local";
  bucket: string;
  files: StorageFileItem[];
}

export interface SightingItem {
  id: string;
  pet_id: string;
  pet_name: string;
  qr_code: string;
  latitude: number;
  longitude: number;
  accuracy_m: number;
  address_label: string;
  message: string;
  reporter_phone: string;
  source: "scan" | "sighting_form";
  notified_email: boolean;
  notified_push: boolean;
  maps_url: string;
  created_at: string;
}

export async function loginAdmin(email: string, password: string) {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Credenciales inválidas");
  }
  if (data.user?.role !== "admin") {
    throw new Error("Esta cuenta no tiene rol de administrador.");
  }
  setAdminToken(data.token);
  return data;
}

export const adminApi = {
  getOverview: () => apiFetch<AdminOverview>("/api/v1/admin/overview"),
  listTags: (status = "", q = "") =>
    apiFetch<{ tags: QRTagItem[] }>(
      `/api/v1/admin/tags?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`
    ),
  createTagsBatch: (count: number, prefix: string) =>
    apiFetch<{ tags: QRTagItem[] }>("/api/v1/admin/tags/batch", {
      method: "POST",
      body: JSON.stringify({ count, prefix }),
    }),
  downloadBatch3MFZip: async (payload: {
    codes: string[];
    style: string;
    color?: string;
    frame_color?: string;
    size_mm?: number;
    qr_scale?: number;
    show_code?: boolean;
  }) => {
    const token = getAdminToken();
    const res = await fetch(`${API_URL}/api/v1/admin/tags/batch-3mf`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Error generando ZIP (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `QRCan-Lote-${payload.style}-${payload.size_mm || 28}mm-${payload.codes.length}.zip`;
    link.click();
    URL.revokeObjectURL(url);
  },
  updateTagStatus: (id: string, status: "unclaimed" | "active" | "disabled") =>
    apiFetch<{ status: string }>(`/api/v1/admin/tags/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  listPets: (q = "") =>
    apiFetch<{ pets: PetItem[] }>(`/api/v1/admin/pets?q=${encodeURIComponent(q)}`),
  createQRWithPet: (payload: Partial<PetItem> & { custom_code?: string }) =>
    apiFetch<PetItem>("/api/v1/admin/pets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePet: (id: string, payload: Partial<PetItem>) =>
    apiFetch<PetItem>(`/api/v1/admin/pets/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deletePet: (id: string) =>
    apiFetch<{ status: string }>(`/api/v1/admin/pets/${id}`, {
      method: "DELETE",
    }),
  listSightings: () => apiFetch<{ sightings: SightingItem[] }>("/api/v1/admin/sightings"),
  listOrders: () => apiFetch<{ orders: AdminOrder[] }>("/api/v1/admin/orders"),
  updateOrder: (
    id: string,
    payload: { status: string; tracking_code: string; tracking_carrier: string }
  ) =>
    apiFetch<AdminOrder>(`/api/v1/admin/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getShippingSettings: () => apiFetch<ShippingSettings>("/api/v1/admin/shipping-settings"),
  updateShippingSettings: (payload: ShippingSettings) =>
    apiFetch<ShippingSettings>("/api/v1/admin/shipping-settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  listStorage: () => apiFetch<StorageOverview>("/api/v1/admin/storage"),
  deleteStorageFile: (name: string) =>
    apiFetch<{ status: string }>(`/api/v1/admin/storage?name=${encodeURIComponent(name)}`, {
      method: "DELETE",
    }),
  uploadPetPhoto: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    const res = await apiFetch<{ url: string }>("/api/v1/uploads/pet-photo", {
      method: "POST",
      body: form,
    });
    return res.url;
  },
};
