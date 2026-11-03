/**
 * Garment Image Resolution & Visual Catalog
 * Resolves uploaded intake/stain photos or high-quality editorial fallback photography.
 */

export const GARMENT_EDITORIAL_IMAGES: Record<string, string> = {
  SHIRT: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&q=80&w=600",
  TROUSER: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&q=80&w=600",
  PANTS: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&q=80&w=600",
  SUIT: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=600",
  BLAZER: "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&q=80&w=600",
  JACKET: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=600",
  SAREE: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=600",
  DRESS: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=600",
  GOWN: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&q=80&w=600",
  KURTA: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=600",
  BLANKET: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80&w=600",
  QUILT: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80&w=600",
  BED_SHEET: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?auto=format&fit=crop&q=80&w=600",
  CURTAIN: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=600",
  CURTAINS: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=600",
  LINEN: "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&q=80&w=600",
  DEFAULT: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&q=80&w=600",
};

export type GarmentImageInfo = {
  url: string;
  isActualPhoto: boolean;
  photoType: "INTAKE_PHOTO" | "STAIN_DEFECT" | "EDITORIAL_SAMPLE";
  allPhotos: Array<{ url: string; label: string }>;
};

export function getGarmentImageInfo(garment?: {
  photos?: Array<{ url: string; id?: string }>;
  stainPhotoUrl?: string | null;
  garmentType?: string | null;
}): GarmentImageInfo {
  const allPhotos: Array<{ url: string; label: string }> = [];

  if (garment?.photos && garment.photos.length > 0) {
    garment.photos.forEach((p, idx) => {
      if (p.url) {
        allPhotos.push({
          url: p.url,
          label: idx === 0 ? "Intake Photo" : `Inspection Photo #${idx + 1}`,
        });
      }
    });
  }

  if (garment?.stainPhotoUrl) {
    // Only add if not already in list
    if (!allPhotos.some((p) => p.url === garment.stainPhotoUrl)) {
      allPhotos.unshift({
        url: garment.stainPhotoUrl,
        label: "Stain / Defect Photo",
      });
    }
  }

  if (allPhotos.length > 0) {
    const isStain = garment?.stainPhotoUrl === allPhotos[0].url;
    return {
      url: allPhotos[0].url,
      isActualPhoto: true,
      photoType: isStain ? "STAIN_DEFECT" : "INTAKE_PHOTO",
      allPhotos,
    };
  }

  const cleanType = (garment?.garmentType || "").toUpperCase().trim().replace(/[-\s]+/g, "_");
  const matched =
    GARMENT_EDITORIAL_IMAGES[cleanType] ||
    Object.entries(GARMENT_EDITORIAL_IMAGES).find(([key]) => cleanType.includes(key))?.[1] ||
    GARMENT_EDITORIAL_IMAGES.DEFAULT;

  return {
    url: matched,
    isActualPhoto: false,
    photoType: "EDITORIAL_SAMPLE",
    allPhotos: [{ url: matched, label: `${garment?.garmentType || "Garment"} Reference` }],
  };
}

