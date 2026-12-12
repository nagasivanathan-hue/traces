import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { eventsData, sortEventsByTitle, withCoordinatorPhonePolicy } from "@/data/events";
import { teamData } from "@/data/team";

describe("Event coordinator photos & phone visibility policy", () => {
  it("hides all girl coordinator numbers and exposes only one boy number when a boy coordinator is present", () => {
    const result = withCoordinatorPhonePolicy([
      { name: "Hariraghavi S", phone: "+91 90807 56927", photoUrl: "/coordinators/hariraghavi-s.webp", gender: "female" },
      { name: "Rakshith Manimaran", phone: "+91 63835 99511", photoUrl: "/coordinators/rakshith-manimaran.webp", gender: "male" },
      { name: "Sundar Srinath K", phone: "+91 63794 75654", photoUrl: "/coordinators/sundar-srinath-k.webp", gender: "male" },
    ]);

    expect(result).toHaveLength(3);
    expect(result[0]?.phone).toBeUndefined();
    expect(result[0]?.photoUrl).toBe("/coordinators/hariraghavi-s.webp");
    expect(result[1]?.phone).toBe("+91 63835 99511");
    expect(result[2]?.phone).toBeUndefined();
  });

  it("exposes at most one number even for girls-only events", () => {
    const result = withCoordinatorPhonePolicy([
      { name: "Vennila P", phone: "+91 93846 74727", gender: "female" },
      { name: "Manasha S", phone: "+91 80986 60322", gender: "female" },
    ]);

    expect(result.filter((c) => Boolean(c.phone))).toHaveLength(1);
    expect(result[0]?.phone).toBe("+91 93846 74727");
    expect(result[1]?.phone).toBeUndefined();
  });

  it("enforces at most one phone per event across eventsData and never shows a girl number when a boy is present", () => {
    for (const ev of eventsData) {
      const withPhones = ev.coordinators.filter((c) => Boolean(c.phone));
      expect(withPhones.length).toBeLessThanOrEqual(1);

      const hasBoy = ev.coordinators.some((c) => c.gender === "male");
      if (hasBoy && withPhones.length > 0) {
        expect(withPhones[0]?.gender).toBe("male");
      }

      for (const c of ev.coordinators) {
        if (c.photoUrl) {
          const filePath = path.join(process.cwd(), "public", c.photoUrl.replace(/^\//, ""));
          expect(fs.existsSync(filePath), `Missing coordinator photo: ${filePath}`).toBe(true);
        }
      }
    }

    for (const member of teamData) {
      if (member.photoUrl) {
        const filePath = path.join(process.cwd(), "public", member.photoUrl.replace(/^\//, ""));
        expect(fs.existsSync(filePath), `Missing team photo: ${filePath}`).toBe(true);
      }
    }
  });

  it("sorts competition coordinator events alphabetically by title with numbers last", () => {
    const sorted = sortEventsByTitle(eventsData.filter((e) => e.coordinators.length > 0));
    const titles = sorted.map((e) => e.title);
    expect(titles).toEqual([
      "Connect X",
      "DYNAMIX",
      "Face Painting",
      "Frame by Frame",
      "GROOVEX",
      "One Man Show",
      "Paper Dressing",
      "Symmetry",
      "TALETRIX",
      "TARANG",
      "Think Like Eleven",
      "UNVOICED",
      "Wall Painting",
      "கவியரங்கம்",
      "மண் வாசனை",
      "3 Pic Story",
    ]);
  });
});
