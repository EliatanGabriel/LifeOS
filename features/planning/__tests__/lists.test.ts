import { describe, expect, it } from "vitest";
import {
  makeMilestoneItem, makeObjectiveItem, makePriorityItem,
  parseMilestoneList, parseObjectiveList, parsePriorityList, parseStringArray,
  serializeMilestoneList, serializeObjectiveList, serializePriorityList,
} from "../lists";

describe("parsePriorityList", () => {
  it("empty", () => {
    expect(parsePriorityList(null)).toEqual([]);
    expect(parsePriorityList("")).toEqual([]);
    expect(parsePriorityList("   ")).toEqual([]);
  });

  it("legacy plain text: one per line", () => {
    const items = parsePriorityList("Buy milk\nCall mom\n\nWrite report");
    expect(items.map((i) => i.text)).toEqual(["Buy milk", "Call mom", "Write report"]);
    expect(items.every((i) => !i.done)).toBe(true);
  });

  it("legacy markdown bullets and checkboxes", () => {
    const items = parsePriorityList("- task a\n* task b\n1. task c\n[x] done task\n[ ] open task");
    expect(items.map((i) => i.text)).toEqual(["task a", "task b", "task c", "done task", "open task"]);
    expect(items.find((i) => i.text === "done task")?.done).toBe(true);
  });

  it("roundtrip JSON", () => {
    const original = [makePriorityItem("alpha", { done: true, taskId: "t1" }), makePriorityItem("beta", { goalId: "g1", projectId: "p1" })];
    const json = serializePriorityList(original);
    const parsed = parsePriorityList(json);
    expect(parsed.map((p) => p.text)).toEqual(["alpha", "beta"]);
    expect(parsed[0].done).toBe(true);
    expect(parsed[0].taskId).toBe("t1");
    expect(parsed[1].goalId).toBe("g1");
    expect(parsed[1].projectId).toBe("p1");
    expect(parsed[0].id).toBe(original[0].id);
  });

  it("normalizes malformed JSON entries", () => {
    const parsed = parsePriorityList(JSON.stringify([{ text: "ok", done: true, extra: 1 }, { nope: true }, "string item", null, 42]));
    expect(parsed.map((p) => p.text)).toEqual(["ok", "string item"]);
    expect(parsed[0].done).toBe(true);
  });

  it("text starting with [ but not JSON falls back to legacy", () => {
    const parsed = parsePriorityList("[x] remember\n[ ] other");
    expect(parsed.map((p) => p.text)).toEqual(["remember", "other"]);
    expect(parsed[0].done).toBe(true);
  });
});

describe("parseObjectiveList", () => {
  it("categories + goal link + roundtrip", () => {
    const original = [makeObjectiveItem("Run marathon", { category: "personal", done: true }), makeObjectiveItem("Raise salary", { category: "professional", goalId: "g9" })];
    const parsed = parseObjectiveList(serializeObjectiveList(original));
    expect(parsed[0].category).toBe("personal");
    expect(parsed[0].done).toBe(true);
    expect(parsed[1].category).toBe("professional");
    expect(parsed[1].goalId).toBe("g9");
  });

  it("invalid category becomes other", () => {
    expect(parseObjectiveList(JSON.stringify([{ text: "x", category: "nope" }]))[0].category).toBe("other");
  });

  it("legacy priorities fallback when objectives empty", () => {
    const parsed = parseObjectiveList(null, "obj A\nobj B");
    expect(parsed.map((o) => o.text)).toEqual(["obj A", "obj B"]);
    expect(parsed[0].category).toBe("other");
  });

  it("objectives take precedence over legacy", () => {
    const parsed = parseObjectiveList(JSON.stringify([{ text: "new", category: "financial" }]), "old text");
    expect(parsed.map((o) => o.text)).toEqual(["new"]);
  });
});

describe("parseMilestoneList", () => {
  it("roundtrip + legacy lines", () => {
    const ms = [makeMilestoneItem("Launch v1", { date: "2026-06-01", done: true })];
    const parsed = parseMilestoneList(serializeMilestoneList(ms));
    expect(parsed[0].title).toBe("Launch v1");
    expect(parsed[0].date).toBe("2026-06-01");
    expect(parsed[0].done).toBe(true);
    expect(parseMilestoneList("- a\n- b").map((m) => m.title)).toEqual(["a", "b"]);
  });
});

describe("parseStringArray", () => {
  it("JSON array of strings", () => {
    expect(parseStringArray('["a","b"]')).toEqual(["a", "b"]);
    expect(parseStringArray('["a", 1, null, "b"]')).toEqual(["a", "b"]);
    expect(parseStringArray(null)).toEqual([]);
    expect(parseStringArray("not json")).toEqual([]);
    expect(parseStringArray("[]")).toEqual([]);
  });
});
