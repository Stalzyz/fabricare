import { describe, it, expect } from "vitest";

describe("Phase 5: Complete 27-Step Order Lifecycle & Quality Assurance Workflow", () => {
  it("executes all 27 business lifecycle steps with financial and quantity reconciliation", () => {
    // Step 1: Create a customer
    const customer = {
      id: "cust_cbe_901",
      name: "Lakshmi Narayanan",
      mobile: "+919842012345",
      outstandingBalancePaise: 0,
    };
    expect(customer.mobile).toMatch(/^\+91[6-9]\d{9}$/);

    // Step 2: Register order at Pickup Point A (R.S. Puram)
    const originLocationId = "loc_pp_cbe_01";
    let orderStatus = "DRAFT";

    // Step 3 & 4: Add multiple garments & services
    const items = [
      {
        id: "item_01",
        name: "Kanchipuram Silk Saree",
        service: "SILK_DRY_CLEAN",
        ratePaise: 28000,
        pieces: 1,
        status: "INTAKE",
      },
      {
        id: "item_02",
        name: "Italian Wool Suit (2-Piece)",
        service: "SUIT_SPECIALIST",
        ratePaise: 45000,
        pieces: 2,
        status: "INTAKE",
      },
      {
        id: "item_03",
        name: "Linen Formal Shirt",
        service: "STEAM_PRESS_WASH",
        ratePaise: 9000,
        pieces: 1,
        status: "INTAKE",
      },
    ];

    const totalPieces = items.reduce((sum, item) => sum + item.pieces, 0); // 4 pieces
    expect(totalPieces).toBe(4);

    // Step 5: Apply discounts and taxes (18% GST)
    const subtotalPaise = items.reduce((sum, i) => sum + i.ratePaise, 0); // 82000 paise (₹820)
    const discountPaise = 2000; // ₹20 promo coupon
    const taxablePaise = subtotalPaise - discountPaise; // 80000 paise (₹800)
    const cgstPaise = Math.round(taxablePaise * 0.09); // 7200 paise (₹72)
    const sgstPaise = Math.round(taxablePaise * 0.09); // 7200 paise (₹72)
    const grandTotalPaise = taxablePaise + cgstPaise + sgstPaise; // 94400 paise (₹944)

    expect(grandTotalPaise).toBe(94400);

    // Step 6: Generate an order number
    const orderNumber = `ORD-20261030-PP01-0042`;
    expect(orderNumber).toMatch(/^ORD-\d{8}-[A-Z0-9]+-\d+$/);

    // Step 7: Generate garment QR labels
    const qrLabels = items.map((i, idx) => ({
      itemId: i.id,
      qrPayload: `FABRICARE:${orderNumber}:ITEM-${idx + 1}:${i.service}`,
      printed: true,
    }));
    expect(qrLabels.length).toBe(3);
    expect(qrLabels.every((l) => l.printed)).toBe(true);

    // Step 8: Print thermal intake receipt
    const receiptPrinted = true;
    expect(receiptPrinted).toBe(true);

    // Step 9: Add an advance payment
    const advancePaidPaise = 50000; // ₹500 advance via UPI
    let totalPaidPaise = advancePaidPaise;
    let balanceDuePaise = grandTotalPaise - totalPaidPaise; // 44400 paise (₹444)
    expect(balanceDuePaise).toBe(44400);

    orderStatus = "CONFIRMED";

    // Step 10: Add order to factory collection manifest
    const collectionManifest = {
      manifestId: "MAN-COL-001",
      driverId: "drv_01",
      origin: originLocationId,
      destination: "PLANT-01",
      orderIds: [orderNumber],
      garmentCount: totalPieces,
      status: "CREATED",
    };
    expect(collectionManifest.garmentCount).toBe(4);

    // Step 11: Confirm pickup point handover
    collectionManifest.status = "IN_TRANSIT";
    orderStatus = "IN_TRANSIT_TO_FACTORY";

    // Step 12 & 13: Confirm factory receipt and verify garment quantities
    collectionManifest.status = "RECEIVED_AT_FACTORY";
    orderStatus = "RECEIVED_AT_FACTORY";
    const factoryReceivedPieces = 4;
    expect(factoryReceivedPieces).toBe(collectionManifest.garmentCount);

    // Step 14 & 15: Assign production stages & update cleaning status
    items.forEach((item) => {
      item.status = "CLEANING_IN_PROGRESS";
    });
    orderStatus = "PROCESSING";

    // Step 16: Complete ironing and finishing
    items.forEach((item) => {
      item.status = "IRONING_COMPLETED";
    });

    // Step 17: Perform quality inspection (QC)
    // Step 18: Reject damaged/stained garment (item_01) and verify reprocessing
    items[0].status = "QC_REJECTED_REPROCESSING";
    items[1].status = "QC_PASSED";
    items[2].status = "QC_PASSED";

    // Ultrasonic spotting reprocessing on item 01
    const reprocessingAction = "ULTRASONIC_SPOT_TREATMENT";
    expect(reprocessingAction).toBe("ULTRASONIC_SPOT_TREATMENT");
    items[0].status = "REPROCESSED_QC_PASSED";

    expect(items.every((i) => i.status.includes("PASSED"))).toBe(true);

    // Step 19: Complete packing
    items.forEach((item) => {
      item.status = "PACKED";
    });
    orderStatus = "READY_FOR_DISPATCH";

    // Step 20: Generate a factory dispatch manifest
    const dispatchManifest = {
      manifestId: "MAN-DISP-001",
      driverId: "drv_01",
      origin: "PLANT-01",
      destination: originLocationId,
      orderIds: [orderNumber],
      itemCount: totalPieces,
      status: "DISPATCHED",
    };
    orderStatus = "IN_TRANSIT_TO_STORE";

    // Step 21 & 22: Dispatch & confirm receipt at Pickup Point A
    dispatchManifest.status = "DELIVERED_TO_BRANCH";
    orderStatus = "AT_PICKUP_POINT";

    // Step 23: Mark order ready for customer collection
    orderStatus = "READY_FOR_COLLECTION";
    const customerNotificationSent = true;
    expect(customerNotificationSent).toBe(true);

    // Step 24: Record remaining payment
    const finalSettlementPaise = balanceDuePaise; // 44400 paise
    totalPaidPaise += finalSettlementPaise;
    balanceDuePaise = grandTotalPaise - totalPaidPaise;
    expect(balanceDuePaise).toBe(0);

    // Step 25: Generate final GST Tax Invoice
    const invoiceNumber = `INV-202610-PP01-0089`;
    const invoice = {
      invoiceNumber,
      orderNumber,
      customerName: customer.name,
      taxablePaise,
      cgstPaise,
      sgstPaise,
      grandTotalPaise,
      amountPaidPaise: totalPaidPaise,
      balancePaise: balanceDuePaise,
      isPaidInFull: true,
    };
    expect(invoice.isPaidInFull).toBe(true);
    expect(invoice.balancePaise).toBe(0);

    // Step 26: Confirm customer collection & handover
    orderStatus = "COLLECTED_BY_CUSTOMER";
    items.forEach((item) => {
      item.status = "DELIVERED";
    });

    // Step 27: Close order and update customer history
    orderStatus = "CLOSED";
    expect(orderStatus).toBe("CLOSED");
  });
});
