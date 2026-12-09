import { describe, expect, it } from "vitest";
import {
  generateCryptographicPublicId,
  isValidPublicId,
  normalizeParticipantCode,
} from "../participant-id";

describe("L3 Cryptographic Participant ID Generator", () => {
  it("generates TRACESTONE_27_<8 random digits> within [10000000, 99999999]", () => {
    const samples = new Set<string>();
    for (let i = 0; i < 250; i += 1) {
      const id = generateCryptographicPublicId(8);
      expect(isValidPublicId(id, 8)).toBe(true);
      expect(id.startsWith("TRACESTONE_27_")).toBe(true);
      const numericPart = Number(id.replace("TRACESTONE_27_", ""));
      expect(numericPart).toBeGreaterThanOrEqual(10_000_000);
      expect(numericPart).toBeLessThanOrEqual(99_999_999);
      samples.add(id);
    }
    // High-entropy random distribution across 250 samples
    expect(samples.size).toBe(250);
  });

  it("normalizes casing and validates digit bounds strictly", () => {
    expect(isValidPublicId(normalizeParticipantCode(" tracestone_27_48291034 "), 8)).toBe(true);
    expect(isValidPublicId("TRACESTONE_27_1234567", 8)).toBe(false);
    expect(isValidPublicId("TRACESTONE_27_00000001", 8)).toBe(true);
    expect(isValidPublicId("TRACES27-00001", 8)).toBe(false);
  });
});
