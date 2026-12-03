import { z } from "zod";
import { validateAndNormalizeIndianPhone } from "@/lib/phone";

export const createOrderSchema = z.object({
  restaurantSlug: z.string().min(1, "Restaurant slug is required"),
  tableToken: z.string().optional().nullable(),
  sessionToken: z.string().optional().nullable(),
  idempotencyKey: z.string().max(128).optional().nullable(),
  orderType: z.enum(["DINE_IN", "TAKEAWAY", "ROOM_DELIVERY"]).default("DINE_IN"),
  customerName: z.string().max(100).optional().nullable(),
  customerPhone: z
    .string()
    .max(25)
    .optional()
    .nullable()
    .refine((val) => {
      if (!val || val.trim() === "") return true; // optional for dine-in unless delivery/takeaway
      const res = validateAndNormalizeIndianPhone(val);
      return res.isValid;
    }, "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (no dummy or repeating numbers)."),
  deliveryAddress: z.string().max(300).optional().nullable(),
  deliveryLandmark: z.string().max(200).optional().nullable(),
  deliveryNotes: z.string().max(300).optional().nullable(),
  paymentMethod: z
    .enum(["CASH_AT_COUNTER", "UPI_ONLINE", "CARD"])
    .default("CASH_AT_COUNTER"),
  notes: z.string().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1, "Item ID is required"),
        variantId: z.string().trim().max(64).optional().nullable(),
        selectedAddons: z
          .array(
            z.object({
              groupId: z.string().trim().min(1).max(64),
              optionId: z.string().trim().min(1).max(64),
            })
          )
          .max(25)
          .optional()
          .nullable(),
        quantity: z
          .number()
          .int()
          .min(1, "Quantity must be at least 1")
          .max(15, "Maximum 15 quantity per dish in a single order"),
        notes: z.string().max(200).optional().nullable(),
      })
    )
    .min(1, "At least one item must be ordered")
    .max(20, "Maximum 20 distinct dishes per single order"),
});

export const updateOrderStatusSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "SERVED", "COMPLETED", "CANCELLED"])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "REFUNDED"]).optional(),
  paymentMethod: z.enum(["CASH_AT_COUNTER", "UPI_ONLINE", "CARD"]).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
