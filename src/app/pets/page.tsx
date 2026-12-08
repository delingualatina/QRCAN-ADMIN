"use client";

import { useEffect, useRef, useState, FormEvent, ChangeEvent } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Tag3DStudioModal } from "@/components/Tag3DStudioModal";
import { adminApi, PUBLIC_WEB_URL, type PetItem } from "@/lib/api";

const ARGENTINA_PROVINCES = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

const EMPTY_FORM = {
  custom_code: "",
  name: "",
  surname: "",
  species: "dog" as "dog" | "cat",
  breed: "",
  age: "",
  notes: "",
  medical_info: "",
  photo_url: "",
  is_lost: false,
  last_seen_location: "",
  owner_first_name: "",
  owner_last_name: "",
  owner_address: "",
  owner_city: "Mar del Plata",
  owner_province: "Buenos Aires",
  owner_email: "",
  contact_phone: "",
  whatsapp: "",
  alt_contact_name: "",
  alt_contact_phone: "",
};

export default function AdminPetsPage() {
  const [pets, setPets] = useState<PetItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create / Edit modal state
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const [editingPetId, setEditingPetId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // 3D Studio modal state
  const [studioPet, setStudioPet] = useState<PetItem | null>(null);

  async function loadPets(query = search) {
    setLoading(true);
    try {
      const res = await adminApi.listPets(query);
      setPets(res.pets);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando mascotas");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPets("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreateModal() {
    setEditingPetId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    createDialogRef.current?.showModal();
  }

  function openEditModal(pet: PetItem) {
    setEditingPetId(pet.id);
    setForm({
      custom_code: pet.qr_code,
      name: pet.name || "",
      surname: pet.surname || "",
      species: pet.species || "dog",
      breed: pet.breed || "",
      age: pet.age || "",
      notes: pet.notes || "",
      medical_info: pet.medical_info || "",
      photo_url: pet.photo_url || "",
      is_lost: pet.is_lost,
      last_seen_location: pet.last_seen_location || "",
      owner_first_name: pet.owner_first_name || "",
      owner_last_name: pet.owner_last_name || "",
      owner_address: pet.owner_address || "",
      owner_city: pet.owner_city || "Mar del Plata",
      owner_province: pet.owner_province || "Buenos Aires",
      owner_email: pet.owner_email || "",
      contact_phone: pet.contact_phone || "",
      whatsapp: pet.whatsapp || pet.contact_phone || "",
      alt_contact_name: pet.alt_contact_name || "",
      alt_contact_phone: pet.alt_contact_phone || "",
    });
    setFormError("");
    createDialogRef.current?.showModal();
  }

  function closeCreateModal() {
    createDialogRef.current?.close();
    setEditingPetId(null);
  }

  function openQRModal(pet: PetItem) {
    setStudioPet(pet);
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormError("");
    try {
      const url = await adminApi.uploadPetPhoto(file);
      setForm((prev) => ({ ...prev, photo_url: url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error subiendo imagen");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      if (editingPetId) {
        await adminApi.updatePet(editingPetId, {
          ...form,
          whatsapp: form.whatsapp || form.contact_phone,
        });
        closeCreateModal();
        await loadPets();
      } else {
        const created = await adminApi.createQRWithPet(form);
        closeCreateModal();
        await loadPets();
        openQRModal(created);
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : editingPetId
          ? "No se pudo actualizar la mascota"
          : "No se pudo crear el QR y la mascota"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleLost(pet: PetItem) {
    try {
      await adminApi.updatePet(pet.id, { ...pet, is_lost: !pet.is_lost });
      await loadPets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado");
    }
  }

  async function handleDelete(pet: PetItem) {
    if (!confirm(`¿Eliminar a ${pet.name} y liberar la chapa ${pet.qr_code}?`)) return;
    try {
      await adminApi.deletePet(pet.id);
      await loadPets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
              Mascotas y Códigos QR
            </h1>
            <p className="text-sm text-light-on-surface-variant">
              Creá chapas QR para perros y gatos con foto, datos de la mascota y datos del dueño.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add_circle
            </span>
            <span>Crear QR + Perro / Gato</span>
          </button>
        </div>

        {/* Search */}
        <search>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadPets(search);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="pet-search" className="sr-only">
              Buscar por nombre, apellido, código QR o dueño
            </label>
            <input
              id="pet-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por mascota, apellido, código QR o dueño..."
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-md bg-white border border-light-outline-variant"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-md bg-light-surface-container text-atlantic-navy font-semibold text-sm hover:bg-light-surface-container-high transition-colors"
            >
              Buscar
            </button>
          </form>
        </search>

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        {/* Pets Table */}
        <div className="bg-white border border-light-outline-variant rounded-lg overflow-hidden">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Listado de mascotas y códigos QR">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Mascota</th>
                  <th className="py-3.5 px-4 font-semibold">Código QR</th>
                  <th className="py-3.5 px-4 font-semibold">Dueño y Dirección</th>
                  <th className="py-3.5 px-4 font-semibold">Teléfono</th>
                  <th className="py-3.5 px-4 font-semibold">Estado</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-light-on-surface-variant">
                      Cargando mascotas...
                    </td>
                  </tr>
                )}
                {!loading && pets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-light-on-surface-variant">
                      No hay mascotas cargadas. Tocá «Crear QR + Perro / Gato» para agregar la primera.
                    </td>
                  </tr>
                )}
                {pets.map((pet) => (
                  <tr key={pet.id} className="border-b border-light-outline-variant/60 hover:bg-light-surface/60">
                    <th scope="row" className="py-3.5 px-4 font-normal">
                      <div className="flex items-center gap-3">
                        {pet.photo_url ? (
                          <img
                            src={pet.photo_url}
                            alt={pet.name}
                            className="w-11 h-11 rounded-md object-cover border border-light-outline-variant shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-md bg-light-surface-container-low flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-atlantic-navy text-[20px]" aria-hidden="true">
                              pets
                            </span>
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-light-on-surface">
                            {pet.name} {pet.surname}
                          </div>
                          <div className="text-xs text-light-on-surface-variant">
                            {pet.species === "cat" ? "Gato" : "Perro"} {pet.breed ? `· ${pet.breed}` : ""}
                          </div>
                        </div>
                      </div>
                    </th>
                    <td className="py-3.5 px-4">
                      <span className="font-code text-xs bg-light-surface-container text-atlantic-navy px-2.5 py-1 rounded-full">
                        {pet.qr_code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-light-on-surface">
                        {[pet.owner_first_name, pet.owner_last_name].filter(Boolean).join(" ") || "—"}
                      </div>
                      <div className="text-xs text-light-on-surface-variant">
                        {[pet.owner_city, pet.owner_province, pet.owner_address].filter(Boolean).join(" · ") || pet.owner_email || "Sin ubicación"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums">{pet.contact_phone}</td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleLost(pet)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                          pet.is_lost
                            ? "bg-warm-amber text-light-on-secondary-container"
                            : "bg-light-safe-container text-light-on-safe-container"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {pet.is_lost ? "warning" : "verified"}
                        </span>
                        <span>{pet.is_lost ? "Extraviado" : "En casa"}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openQRModal(pet)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-warm-amber text-light-on-secondary-container text-xs font-semibold hover:bg-light-secondary-container"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            view_in_ar
                          </span>
                          <span>Preview 3D / QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(pet)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant text-atlantic-navy hover:bg-light-surface-container-low"
                          aria-label={`Editar foto y datos de ${pet.name}`}
                          title="Editar foto y datos"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <a
                          href={`${PUBLIC_WEB_URL}/c/${pet.qr_code}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
                          aria-label={`Abrir perfil público de ${pet.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            open_in_new
                          </span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(pet)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-light-outline-variant text-light-error hover:bg-light-error-container"
                          aria-label={`Eliminar a ${pet.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Native Modal Dialog: Create QR + Dog/Cat */}
      <dialog
        ref={createDialogRef}
        aria-labelledby="create-pet-title"
        className="w-full max-w-2xl rounded-xl p-0 border border-light-outline-variant bg-white text-light-on-surface shadow-xl"
      >
        <div className="p-6 border-b border-light-outline-variant flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div>
            <h1 id="create-pet-title" className="font-headline text-xl font-bold text-atlantic-navy">
              {editingPetId ? `Editar mascota y foto (${form.custom_code})` : "Crear código QR + Mascota"}
            </h1>
            <p className="text-xs text-light-on-surface-variant">
              {editingPetId
                ? "Actualizá la foto, los datos de la mascota o el contacto del dueño."
                : "Genera la chapa QR activa vinculada a un perro o gato con foto y datos del dueño."}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCreateModal}
            aria-label="Cerrar ventana"
            className="w-10 h-10 rounded-full border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleCreateSubmit} className="p-6 flex flex-col gap-5">
          {/* Species Radio Group */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-semibold text-light-on-surface">Especie *</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="cursor-pointer">
                <input
                  type="radio"
                  name="species"
                  value="dog"
                  checked={form.species === "dog"}
                  onChange={() => setForm((p) => ({ ...p, species: "dog" }))}
                  className="sr-only peer"
                />
                <div className="min-h-[48px] px-4 py-2.5 rounded-md border border-light-outline-variant peer-checked:bg-atlantic-navy peer-checked:text-white peer-checked:border-atlantic-navy flex items-center justify-center gap-2 font-semibold text-sm">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    pets
                  </span>
                  <span>Perro</span>
                </div>
              </label>
              <label className="cursor-pointer">
                <input
                  type="radio"
                  name="species"
                  value="cat"
                  checked={form.species === "cat"}
                  onChange={() => setForm((p) => ({ ...p, species: "cat" }))}
                  className="sr-only peer"
                />
                <div className="min-h-[48px] px-4 py-2.5 rounded-md border border-light-outline-variant peer-checked:bg-atlantic-navy peer-checked:text-white peer-checked:border-atlantic-navy flex items-center justify-center gap-2 font-semibold text-sm">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    pets
                  </span>
                  <span>Gato</span>
                </div>
              </label>
            </div>
          </fieldset>

          {/* Pet Photo Upload */}
          <div className="flex flex-col gap-2">
            <label htmlFor="pet-photo-file" className="text-xs font-semibold text-light-on-surface">
              Foto de la mascota
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {form.photo_url ? (
                <img
                  src={form.photo_url}
                  alt="Vista previa de mascota"
                  className="w-20 h-20 rounded-lg object-cover border border-light-outline-variant"
                />
              ) : (
                <div className="w-20 h-20 rounded-lg bg-light-surface-container-low border border-dashed border-light-outline flex items-center justify-center text-light-on-surface-variant">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    add_a_photo
                  </span>
                </div>
              )}
              <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
                <input
                  id="pet-photo-file"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="text-sm"
                />
                <span className="text-xs text-light-on-surface-variant">
                  {uploadingPhoto ? "Subiendo imagen..." : "Subí una foto JPG, PNG o WEBP (máx. 10 MB)."}
                </span>
              </div>
            </div>
          </div>

          {/* Pet Name + Surname */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="pet-name" className="text-xs font-semibold">
                Nombre de la mascota *
              </label>
              <input
                id="pet-name"
                name="name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ej: Toto"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="pet-surname" className="text-xs font-semibold">
                Apellido de la mascota
              </label>
              <input
                id="pet-surname"
                name="surname"
                type="text"
                value={form.surname}
                onChange={(e) => setForm((p) => ({ ...p, surname: e.target.value }))}
                placeholder="Ej: Fernández"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
          </div>

          {/* Breed, Age, Optional Custom Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="pet-breed" className="text-xs font-semibold">
                Raza / Tamaño
              </label>
              <input
                id="pet-breed"
                type="text"
                value={form.breed}
                onChange={(e) => setForm((p) => ({ ...p, breed: e.target.value }))}
                placeholder="Mestizo mediano"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="pet-age" className="text-xs font-semibold">
                Edad
              </label>
              <input
                id="pet-age"
                type="text"
                value={form.age}
                onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
                placeholder="4 años"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="custom-code" className="text-xs font-semibold">
                Código QR {editingPetId ? "(fijo)" : "(opcional)"}
              </label>
              <input
                id="custom-code"
                type="text"
                disabled={Boolean(editingPetId)}
                value={form.custom_code}
                onChange={(e) => setForm((p) => ({ ...p, custom_code: e.target.value.toUpperCase() }))}
                placeholder="Auto (MDQ...)"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant font-code uppercase disabled:bg-light-surface"
              />
            </div>
          </div>

          <hr className="border-light-outline-variant" />

          {/* Owner Info */}
          <h2 className="font-headline text-base font-bold text-atlantic-navy">Datos del dueño</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-first" className="text-xs font-semibold">
                Nombre del dueño *
              </label>
              <input
                id="owner-first"
                type="text"
                required
                autoComplete="given-name"
                value={form.owner_first_name}
                onChange={(e) => setForm((p) => ({ ...p, owner_first_name: e.target.value }))}
                placeholder="Lucía"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-last" className="text-xs font-semibold">
                Apellido del dueño *
              </label>
              <input
                id="owner-last"
                type="text"
                required
                autoComplete="family-name"
                value={form.owner_last_name}
                onChange={(e) => setForm((p) => ({ ...p, owner_last_name: e.target.value }))}
                placeholder="Fernández"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-city" className="text-xs font-semibold">
                Localidad / Ciudad *
              </label>
              <input
                id="owner-city"
                type="text"
                required
                value={form.owner_city}
                onChange={(e) => setForm((p) => ({ ...p, owner_city: e.target.value }))}
                placeholder="Ej: Mar del Plata, Rosario, Córdoba..."
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-province" className="text-xs font-semibold">
                Provincia *
              </label>
              <select
                id="owner-province"
                required
                value={form.owner_province}
                onChange={(e) => setForm((p) => ({ ...p, owner_province: e.target.value }))}
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant bg-white"
              >
                {ARGENTINA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="owner-address" className="text-xs font-semibold">
              Dirección del dueño *
            </label>
            <input
              id="owner-address"
              type="text"
              required
              autoComplete="street-address"
              value={form.owner_address}
              onChange={(e) => setForm((p) => ({ ...p, owner_address: e.target.value }))}
              placeholder="Ej: Calle y altura o barrio"
              className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-phone" className="text-xs font-semibold">
                Teléfono / WhatsApp *
              </label>
              <input
                id="owner-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={form.contact_phone}
                onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
                placeholder="+54 9 223 555-0148"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="owner-email" className="text-xs font-semibold">
                Email del dueño (para alertas de extravío) *
              </label>
              <input
                id="owner-email"
                type="email"
                required
                autoComplete="email"
                value={form.owner_email}
                onChange={(e) => setForm((p) => ({ ...p, owner_email: e.target.value }))}
                placeholder="lucia@ejemplo.com"
                className="min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
              />
            </div>
          </div>

          {/* Medical & Notes */}
          <div className="flex flex-col gap-1">
            <label htmlFor="pet-medical" className="text-xs font-semibold">
              Alergias y medicación
            </label>
            <textarea
              id="pet-medical"
              rows={2}
              value={form.medical_info}
              onChange={(e) => setForm((p) => ({ ...p, medical_info: e.target.value }))}
              placeholder="Ej: Alérgico al pollo. Toma Enalapril 5 mg cada 12 hs."
              className="px-3.5 py-2.5 rounded-md border border-light-outline-variant"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="pet-notes" className="text-xs font-semibold">
              Notas de comportamiento
            </label>
            <textarea
              id="pet-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Ej: Muy dócil, responde a su nombre."
              className="px-3.5 py-2.5 rounded-md border border-light-outline-variant"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <input
              id="pet-is-lost"
              type="checkbox"
              checked={form.is_lost}
              onChange={(e) => setForm((p) => ({ ...p, is_lost: e.target.checked }))}
              className="w-5 h-5 accent-warm-amber"
            />
            <label htmlFor="pet-is-lost" className="text-sm font-semibold text-light-on-surface">
              Marcar como mascota perdida (activa alerta inmediata por email y push al escanear)
            </label>
          </div>

          {formError && (
            <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeCreateModal}
              className="min-h-[48px] px-5 rounded-md border border-light-outline-variant font-semibold text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="min-h-[48px] px-6 rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary disabled:opacity-60"
            >
              {submitting
                ? "Guardando..."
                : editingPetId
                ? "Guardar cambios"
                : "Crear QR y guardar mascota"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Interactive 3D Preview & Multi-format Download Studio */}
      <Tag3DStudioModal
        code={studioPet?.qr_code ?? null}
        petName={studioPet ? studioPet.name : undefined}
        petPhone={studioPet?.contact_phone || undefined}
        onClose={() => setStudioPet(null)}
      />
    </AdminShell>
  );
}
