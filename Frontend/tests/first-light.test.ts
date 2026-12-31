import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { editionAt, timeLeft, firstLight, transitions } from "../lib/first-light";

describe("KRAVIA seasonal release in Indian Standard Time", () => {
  it("advances on the exact boundary and returns to the normal site", () => {
    const modes = ["off", "countdown", "minute", "final", "live", "gold", "quiet", "off"];
    transitions.forEach((value, i) => {
      expect(editionAt(value - 1)).toBe(modes[i]);
      expect(editionAt(value)).toBe(modes[i + 1]);
    });
    expect(editionAt(Date.parse("2026-12-31T18:30:00Z"))).toBe("live");
    expect(editionAt(Date.parse("2027-01-07T18:30:00Z"))).toBe("off");
    expect(editionAt(Date.parse("2027-01-05T18:30:00Z"))).toBe("quiet");
  });
  it("never displays negative time or rolls over an hour early", () => {
    expect(timeLeft(firstLight.starts)).toBe("06:00:00");
    expect(timeLeft(firstLight.midnight - 9999)).toBe("00:00:10");
    expect(timeLeft(firstLight.midnight - 1)).toBe("00:00:01");
    expect(timeLeft(firstLight.midnight + 1)).toBe("00:00:00");
  });
  it("allows an explicit standalone preview without changing the public schedule", () => {
    expect(editionAt(firstLight.ends, true)).toBe("review");
    expect(editionAt(firstLight.ends)).toBe("off");
  });
});

it("preserves the vendored Three.js r180 build and its license", () => {
  const root = new URL("../public/new-year-2027/", import.meta.url);
  const renderer = readFileSync(new URL("three.mjs", root));
  expect(createHash("sha256").update(renderer).digest("hex")).toBe(
    "c574e1904b0fa13306e9d8957aaee4aca3c295bf968f0b48db4ab8127af8fc36",
  );
  const notices = readFileSync(new URL("licenses.txt", root), "utf8");
  expect(notices).toContain("The MIT License");
  expect(notices).toContain("three.js authors");
});
