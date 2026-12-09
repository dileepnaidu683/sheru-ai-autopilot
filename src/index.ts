import { runtimePolicy, assertZeroBudgetCompliance } from "./config/budgetGuard.js";

async function main(): Promise<void> {
  console.log("========================================");
  console.log("   SHERU AI AUTOPILOT - SYSTEM BOOT     ");
  console.log("========================================");
  console.log(`Zero-Budget Lock : ${!runtimePolicy.ALLOW_PAID_API ? "ACTIVE (₹0 Max)" : "CUSTOM"}`);
  console.log(`YouTube Privacy  : ${runtimePolicy.YOUTUBE_DEFAULT_PRIVACY.toUpperCase()}`);
  console.log(`Autopilot Status : ${runtimePolicy.AUTOPILOT_PAUSED ? "PAUSED" : "READY"}`);

  // Verify guard allows free providers
  assertZeroBudgetCompliance({
    providerName: "system-health-check",
    isPaidEndpoint: false,
    estimatedCostInr: 0,
  });

  console.log("\nPhase 1.1 Foundation verified successfully.");
}

main().catch((error: unknown) => {
  console.error("Fatal boot error:", error);
  process.exit(1);
});
