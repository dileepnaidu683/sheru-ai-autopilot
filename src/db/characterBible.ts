import { getSupabaseClient } from "./supabaseClient.js";

export interface CharacterVoiceProfile {
  gender: string;
  pitch: string;
  rate: string;
  tone: string;
  telugu_style: string;
}

export interface CharacterRecord {
  id: string;
  slug: string;
  name: string;
  telugu_name: string;
  role: string;
  species: string;
  fur_and_face: string;
  clothing_and_accessories: string;
  personality: string;
  voice_profile: CharacterVoiceProfile;
  relationships: string;
  visual_prompt_anchor: string;
  reference_image_url: string | null;
  story_history: string[];
  is_core: boolean;
}

const REQUIRED_CORE_SLUGS = [
  "sheru-bhai",
  "kaal",
  "rudra",
  "inspector-vikram",
] as const;

export async function getAllCharacters(): Promise<CharacterRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("characters")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`[CHARACTER BIBLE] Failed to load characters: ${error.message}`);
  }

  return (data ?? []) as CharacterRecord[];
}

export async function verifyCoreCharacterBible(): Promise<CharacterRecord[]> {
  const characters = await getAllCharacters();
  const existingSlugs = new Set(characters.map((c) => c.slug));

  const missing = REQUIRED_CORE_SLUGS.filter((slug) => !existingSlugs.has(slug));
  if (missing.length > 0) {
    throw new Error(
      `[CHARACTER BIBLE] Missing required core characters: ${missing.join(", ")}. Re-run the Phase 1.2 SQL script in Supabase.`
    );
  }

  return characters;
}

/**
 * Generates a locked prompt block that guarantees Sheru Bhai and other cast
 * members maintain identical fur, scars, clothing, and accessories in every scene.
 */
export function buildCharacterConsistencyPrompt(character: CharacterRecord): string {
  return [
    `${character.name} (${character.species})`,
    `Appearance: ${character.fur_and_face}`,
    `Outfit: ${character.clothing_and_accessories}`,
    `Visual Anchor: ${character.visual_prompt_anchor}`,
  ].join(" | ");
}
