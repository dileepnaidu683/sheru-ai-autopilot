import { runtimePolicy, assertZeroBudgetCompliance } from "./config/budgetGuard.js";
import { verifyCoreCharacterBible } from "./db/characterBible.js";
import { logAutopilotEvent } from "./db/supabaseClient.js";

async function main(): Promise<void> {
  console.log("========================================");
  console.log("   SHERU AI AUTOPILOT - SYSTEM BOOT     ");
  console.log("========================================");
  console.log(`Zero-Budget Lock : ${!runtimePolicy.ALLOW_PAID_API ? "ACTIVE (₹0 Max)" : "CUSTOM"}`);
  console.log(`YouTube Privacy  : ${runtimePolicy.YOUTUBE_DEFAULT_PRIVACY.toUpperCase()}`);
  console.log(`Autopilot Status : ${runtimePolicy.AUTOPILOT_PAUSED ? "PAUSED" : "READY"}`);

  // 1. Verify Zero-Budget Guard allows free-tier operations
  assertZeroBudgetCompliance({
    providerName: "supabase-free-tier",
    isPaidEndpoint: false,
    estimatedCostInr: 0,
  });

  // 2. Verify Cloud Database & Permanent Character Bible (READ test)
  const characters = await verifyCoreCharacterBible();
  console.log(`\nCharacter Bible Loaded (${characters.length} permanent characters):`);
  for (const char of characters) {
    console.log(`  - ${char.name} (${char.telugu_name}) | ${char.role}`);
  }

  // 3. Record Cloud Boot Health Check (WRITE test — also keeps Supabase active)
  await logAutopilotEvent(
    "phase-1.2-boot",
    "success",
    "Supabase connection and Character Bible verified.",
    {
      characterCount: characters.length,
      zeroBudgetLocked: !runtimePolicy.ALLOW_PAID_API,
      youtubePrivacy: runtimePolicy.YOUTUBE_DEFAULT_PRIVACY,
    }
  );

  console.log("\nPhase 1.2 Cloud Memory & Character Bible verified successfully.");
}

main().catch((error: unknown) => {
  console.error("Fatal boot error:", error);
  process.exit(1);
});
