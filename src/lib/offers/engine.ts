import type { Offer, OfferType } from "@prisma/client";

export interface OfferEvaluationResult {
  eligible: boolean;
  discountPaise: number;
  finalTotalPaise: number;
  reason?: string;
  appliedOffer?: {
    id: string;
    code: string;
    title: string;
    type: OfferType;
    value: number;
  };
}

/**
 * Pure calculation of offer discount amount given an offer and order subtotal in paise.
 */
export function calculateOfferDiscount(
  offer: Pick<Offer, "type" | "value" | "minOrderPaise" | "maxDiscountPaise">,
  subtotalPaise: number
): { discountPaise: number; eligible: boolean; reason?: string } {
  if (subtotalPaise < offer.minOrderPaise) {
    return {
      discountPaise: 0,
      eligible: false,
      reason: `Minimum order value of ₹${(offer.minOrderPaise / 100).toFixed(2)} required`,
    };
  }

  let discount = 0;

  if (offer.type === "PERCENTAGE") {
    // Value represents percentage (e.g. 20 for 20%)
    discount = Math.round((subtotalPaise * offer.value) / 100);
    if (offer.maxDiscountPaise && offer.maxDiscountPaise > 0) {
      discount = Math.min(discount, offer.maxDiscountPaise);
    }
  } else if (offer.type === "FLAT_DISCOUNT" || offer.type === "FREE_SERVICE") {
    // Value represents flat paise (e.g. 10000 for ₹100)
    discount = Math.min(offer.value, subtotalPaise);
  }

  // Ensure discount never exceeds subtotal or becomes negative
  discount = Math.max(0, Math.min(discount, subtotalPaise));

  return {
    discountPaise: discount,
    eligible: true,
  };
}

/**
 * Pure validation of offer constraints (expiry, limits, branch restrictions).
 */
export function validateOfferRules(
  offer: Pick<
    Offer,
    | "id"
    | "code"
    | "title"
    | "type"
    | "value"
    | "isActive"
    | "startDate"
    | "endDate"
    | "minOrderPaise"
    | "maxDiscountPaise"
    | "usageLimit"
    | "perCustomerLimit"
    | "locationIds"
  >,
  params: {
    locationId: string;
    subtotalPaise: number;
    currentGlobalUsages?: number;
    customerUsages?: number;
    now?: Date;
  }
): { valid: boolean; error?: string } {
  const now = params.now || new Date();

  if (!offer.isActive) {
    return { valid: false, error: "Promo code is inactive" };
  }

  if (now < new Date(offer.startDate)) {
    return { valid: false, error: "Promo code has not started yet" };
  }

  if (offer.endDate && now > new Date(offer.endDate)) {
    return { valid: false, error: "Promo code has expired" };
  }

  if (
    offer.locationIds &&
    offer.locationIds.length > 0 &&
    !offer.locationIds.includes(params.locationId)
  ) {
    return { valid: false, error: "Promo code is not valid at this store location" };
  }

  if (
    typeof offer.usageLimit === "number" &&
    typeof params.currentGlobalUsages === "number" &&
    params.currentGlobalUsages >= offer.usageLimit
  ) {
    return { valid: false, error: "Promo code maximum usage limit reached" };
  }

  if (
    typeof offer.perCustomerLimit === "number" &&
    typeof params.customerUsages === "number" &&
    params.customerUsages >= offer.perCustomerLimit
  ) {
    return { valid: false, error: "You have already reached the usage limit for this promo code" };
  }

  if (params.subtotalPaise < offer.minOrderPaise) {
    return {
      valid: false,
      error: `Order subtotal must be at least ₹${(offer.minOrderPaise / 100).toFixed(2)}`,
    };
  }

  return { valid: true };
}
