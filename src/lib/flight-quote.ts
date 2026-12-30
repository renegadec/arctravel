import { z } from "zod";

// Shared contract for the staff flight-quote PDF. The browser only sends the
// selected flights and search context; the server applies the saved markup.

const flightQuoteAirportSchema = z.object({
  code: z.string().trim().min(2).max(4),
  name: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  // Local airport datetime from the provider, e.g. "2027-01-06 09:25".
  time: z
    .string()
    .trim()
    .max(40)
    .regex(/^\d{4}-\d{1,2}-\d{1,2}[T ]\d{1,2}:\d{2}/),
});

const flightQuoteSegmentSchema = z.object({
  airline: z.string().trim().min(1).max(80),
  flightNumber: z.string().trim().min(1).max(24),
  cabin: z.string().trim().min(1).max(40),
  from: flightQuoteAirportSchema,
  to: flightQuoteAirportSchema,
  duration: z.number().finite().min(0).max(100000),
});

const flightQuoteLayoverSchema = z.object({
  code: z.string().trim().min(2).max(4),
  name: z.string().trim().min(1).max(80),
  duration: z.number().finite().min(0).max(100000),
  overnight: z.boolean().optional(),
});

const flightQuoteLegSchema = z.object({
  flights: z.array(flightQuoteSegmentSchema).min(1).max(8),
  layovers: z.array(flightQuoteLayoverSchema).max(8),
  totalDuration: z.number().finite().min(0).max(100000),
  fare: z.number().finite().positive().max(10_000_000),
});

export const flightQuoteRequestSchema = z
  .object({
    tripType: z.enum(["round", "oneway"]),
    departureCode: z.string().trim().min(2).max(4),
    arrivalCode: z.string().trim().min(2).max(4),
    outboundDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    returnDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    preparedFor: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .transform((value) => value.replace(/\s+/g, " "))
      .optional(),
    passengers: z.object({
      adults: z.number().int().min(1).max(9),
      children: z.number().int().min(0).max(8),
      infants: z.number().int().min(0).max(9),
      cabinClass: z.string().trim().min(1).max(30),
    }),
    outbound: flightQuoteLegSchema,
    return: flightQuoteLegSchema.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    const { adults, children, infants } = value.passengers;
    if (adults + children + infants > 9) {
      ctx.addIssue({
        code: "custom",
        path: ["passengers"],
        message: "A maximum of 9 travellers is supported.",
      });
    }
    if (infants > adults) {
      ctx.addIssue({
        code: "custom",
        path: ["passengers", "infants"],
        message: "Each infant must travel with an adult.",
      });
    }

    if (value.tripType === "round") {
      if (!value.returnDate) {
        ctx.addIssue({
          code: "custom",
          path: ["returnDate"],
          message: "A return date is required for a round trip.",
        });
      }
      if (!value.return) {
        ctx.addIssue({
          code: "custom",
          path: ["return"],
          message: "A return flight is required for a round trip.",
        });
      }
      if (value.returnDate && value.returnDate < value.outboundDate) {
        ctx.addIssue({
          code: "custom",
          path: ["returnDate"],
          message: "The return date cannot be before the outbound date.",
        });
      }
    }
  });

export type FlightQuoteAirport = z.infer<typeof flightQuoteAirportSchema>;
export type FlightQuoteSegment = z.infer<typeof flightQuoteSegmentSchema>;
export type FlightQuoteLayover = z.infer<typeof flightQuoteLayoverSchema>;
export type FlightQuoteLeg = z.infer<typeof flightQuoteLegSchema>;
export type FlightQuotePassengers = z.infer<
  typeof flightQuoteRequestSchema
>["passengers"];
export type FlightQuotePayload = z.infer<typeof flightQuoteRequestSchema>;
