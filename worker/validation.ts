import { categories, type Product } from '../src/data';
import { maxProductImages, type CustomerDetails, type StoreSettings } from '../src/store-types';

export class InputError extends Error {}

export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError('Données invalides.');
  return value as Record<string, unknown>;
}

export function field(value: unknown, label: string, max: number, required = true): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new InputError(`${label} : valeur invalide.`);
  }
  return value.trim();
}

export function slugField(value: unknown) {
  const slug = field(value, 'Identifiant', 100);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new InputError('Identifiant invalide.');
  return slug;
}

export function validateSettings(value: unknown): StoreSettings {
  const data = record(value);
  const whatsapp = field(data.whatsapp, 'WhatsApp', 15);
  if (!/^[1-9]\d{7,14}$/.test(whatsapp)) throw new InputError('Indiquez un numéro WhatsApp international sans le signe +.');
  const instagram = field(data.instagram, 'Instagram', 250);
  if (!/^https:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9_.]+\/?$/.test(instagram)) throw new InputError('Indiquez une URL de profil Instagram.');
  return {
    whatsapp,
    instagram,
    location: field(data.location, 'Localisation', 100),
    announcement: field(data.announcement, 'Annonce', 180),
  };
}

function validateImage(value: unknown) {
  const image = record(value);
  const src = field(image.src, 'URL de l’image', 500);
  if (!/^\/api\/images\/[a-f0-9-]{36}$/.test(src) && !/^\/images\/[a-zA-Z0-9/_-]+\.(webp|png|jpe?g|avif)$/i.test(src)) {
    let url: URL;
    try { url = new URL(src); } catch { throw new InputError('URL d’image invalide.'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw new InputError('Utilisez une URL d’image HTTPS.');
  }
  return { src, alt: field(image.alt, 'Texte alternatif', 180, false) };
}

export function validateProduct(value: unknown, slug: string, id: number): Product {
  const data = record(value);
  const category = categories.find(item => item.slug === data.category);
  if (!category) throw new InputError('Catégorie invalide.');
  const price = data.price;
  if (price !== null && (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > 100000)) {
    throw new InputError('Prix invalide.');
  }
  if (!Array.isArray(data.images) || !data.images.length || data.images.length > maxProductImages) throw new InputError(`Ajoutez entre 1 et ${maxProductImages} images.`);
  if (!Array.isArray(data.variations) || data.variations.length > 30) throw new InputError('Variantes invalides.');
  const specs = Object.entries(record(data.specifications));
  if (specs.length > 20) throw new InputError('Trop de caractéristiques.');
  return {
    id, slug, category: category.slug, price,
    name: field(data.name, 'Nom', 140),
    description: field(data.description, 'Description', 4000),
    priceUnit: field(data.priceUnit ?? '', 'Unité', 25, false) || undefined,
    badge: field(data.badge ?? '', 'Badge', 45, false) || undefined,
    featured: data.featured === true,
    demo: data.demo === true,
    images: data.images.map(validateImage),
    variations: [...new Set(data.variations.map(item => field(item, 'Variante', 80)))],
    specifications: Object.fromEntries(specs.map(([key, entry]) => [field(key, 'Caractéristique', 70), field(entry, 'Valeur', 200)])),
  };
}

export function validateCustomer(value: unknown): CustomerDetails {
  const data = record(value);
  const phone = field(data.phone, 'Téléphone', 25);
  if (!/^\+?[0-9](?:[ .-]*[0-9]){7,14}$/.test(phone)) throw new InputError('Numéro de téléphone invalide.');
  return {
    phone,
    name: field(data.name, 'Nom', 100),
    city: field(data.city, 'Ville', 80),
    address: field(data.address, 'Adresse', 250),
    note: field(data.note ?? '', 'Note', 300, false),
  };
}
