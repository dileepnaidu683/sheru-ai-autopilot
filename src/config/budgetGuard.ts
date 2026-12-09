import "dotenv/config";
import { z } from "zod";

const PolicySchema = z.object({
  ALLOW_PAID_API: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  MAX_DAILY_BUDGET_INR: z.coerce.number().min(0).default(0),
  YOUTUBE_DEFAULT_PRIVACY: z
    .enum(["private", "unlisted", "public"])
    .default("private"),
  AUTOPILOT_PAUSED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

export type RuntimePolicy = z.infer<typeof PolicySchema>;

export const runtimePolicy: RuntimePolicy = PolicySchema.parse(process.env);

export interface ProviderCostDescriptor {
  providerName: string;
  isPaidEndpoint: boolean;
  estimatedCostInr: number;
}

/**
 * Hard gate called before EVERY external AI API request.
 * Throws immediately if a paid endpoint is attempted while ₹0 mode is active.
 */
export function assertZeroBudgetCompliance(
  descriptor: ProviderCostDescriptor
): void {
  if (runtimePolicy.AUTOPILOT_PAUSED) {
    throw new Error(
      `[BUDGET GUARD] Autopilot is PAUSED. Blocked call to ${descriptor.providerName}.`
    );
  }

  if (descriptor.isPaidEndpoint && !runtimePolicy.ALLOW_PAID_API) {
    throw new Error(
      `[BUDGET GUARD] Blocked PAID provider "${descriptor.providerName}". ALLOW_PAID_API is false (₹0 protection active).`
    );
  }

  if (descriptor.estimatedCostInr > runtimePolicy.MAX_DAILY_BUDGET_INR) {
    throw new Error(
      `[BUDGET GUARD] Blocked "${descriptor.providerName}" (est. ₹${descriptor.estimatedCostInr}) exceeding daily cap ₹${runtimePolicy.MAX_DAILY_BUDGET_INR}.`
    );
  }
}

// Self-test when run directly via `npm run check:budget`
if (process.argv[1]?.endsWith("budgetGuard.ts")) {
  console.log("Loaded Runtime Policy:", runtimePolicy);

  // Test 1: Free provider should pass
  assertZeroBudgetCompliance({
    providerName: "gemini-free-tier",
    isPaidEndpoint: false,
    estimatedCostInr: 0,
  });
  console.log("PASS: Free provider allowed.");

  // Test 2: Paid provider must be blocked
  try {
    assertZeroBudgetCompliance({
      providerName: "openai-paid-gpt",
      isPaidEndpoint: true,
      estimatedCostInr: 5,
    });
    console.error("FAIL: Paid provider was NOT blocked!");
    process.exit(1);
  } catch (err) {
    console.log("PASS: Paid provider blocked ->", (err as Error).message);
  }
}
