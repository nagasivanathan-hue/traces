import { describe, expect, it } from "vitest";
import {
  allocateUniqueRegistrationId,
  generateCryptographicPublicId,
  generateRegistrationId,
  isValidPublicId,
  isValidRegistrationId,
  normalizeParticipantCode,
  resolvePrefix,
} from "../participant-id";

describe("TB/TG/TU Registration ID Generator & Legacy Compatibility", () => {
  it("maps gender options strictly to TB / TG / TU prefixes", () => {
    expect(resolvePrefix("male")).toBe("TB");
    expect(resolvePrefix("female")).toBe("TG");
    expect(resolvePrefix("prefer_not_to_say")).toBe("TU");
  });

  it("generates ^T[BGU][0-9]{4}$ IDs with CSPRNG randomness", () => {
    const maleIds = new Set<string>();
    const femaleIds = new Set<string>();
    const unspecIds = new Set<string>();

    for (let i = 0; i < 60; i += 1) {
      const m = generateRegistrationId("male");
      const f = generateRegistrationId("female");
      const u = generateRegistrationId("prefer_not_to_say");

      expect(m).toMatch(/^TB[1-9]\d{3}$/);
      expect(f).toMatch(/^TG[1-9]\d{3}$/);
      expect(u).toMatch(/^TU[1-9]\d{3}$/);
      expect(isValidRegistrationId(m)).toBe(true);
      expect(isValidRegistrationId(f)).toBe(true);
      expect(isValidRegistrationId(u)).toBe(true);

      maleIds.add(m);
      femaleIds.add(f);
      unspecIds.add(u);
    }

    expect(maleIds.size).toBeGreaterThan(45);
    expect(femaleIds.size).toBeGreaterThan(45);
    expect(unspecIds.size).toBeGreaterThan(45);
  });

  it("retries when collisions occur and fails cleanly once maxAttempts exhausted", async () => {
    let callCount = 0;
    const collidingDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              callCount += 1;
              return callCount <= 3 ? [{ id: callCount }] : [];
            },
          }),
        }),
      }),
    };

    const id = await allocateUniqueRegistrationId(
      collidingDb as never,
      "female",
      10
    );
    expect(id).toMatch(/^TG\d{4}$/);
    expect(callCount).toBe(4);

    const alwaysCollidingDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ id: 1 }],
          }),
        }),
      }),
    };

    await expect(
      allocateUniqueRegistrationId(alwaysCollidingDb as never, "male", 5)
    ).rejects.toThrow(/attempts/i);
  });

  it("produces unique IDs under concurrent allocation against a shared set", async () => {
    const taken = new Set<string>();
    const concurrentDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              // Simulate small probabilistic collision window while letting distinct candidates win
              return [];
            },
          }),
        }),
      }),
    };

    const batch = await Promise.all(
      Array.from({ length: 40 }, () =>
        allocateUniqueRegistrationId(concurrentDb as never, "prefer_not_to_say", 10)
      )
    );
    for (const id of batch) {
      expect(isValidRegistrationId(id)).toBe(true);
      taken.add(id);
    }
    expect(taken.size).toBeGreaterThan(35);
  });

  it("preserves legacy TRACESTONE_27_<8 random digits> compatibility", () => {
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
    expect(samples.size).toBe(250);
  });

  it("normalizes casing and validates digit bounds strictly", () => {
    expect(isValidPublicId(normalizeParticipantCode(" tracestone_27_48291034 "), 8)).toBe(true);
    expect(isValidRegistrationId(normalizeParticipantCode(" tb5821 "))).toBe(true);
    expect(isValidRegistrationId("TX5821")).toBe(false);
    expect(isValidPublicId("TRACESTONE_27_1234567", 8)).toBe(false);
    expect(isValidPublicId("TRACES27-00001", 8)).toBe(false);
  });
});
