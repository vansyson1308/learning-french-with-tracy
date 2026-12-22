/** P5a: two days off a week never end a streak; a longer pause rests it. Run in five timezones by CI. */
import { describe, expect, test } from "bun:test";

import { addDays, dayString } from "../dates";
import { daysAway, daysPractised, returning, streakAfterToday, streakStatus, type StreakState } from "../streak";

// Monday 2 March 2026, local evening; the weeks after it hold the spring clock changes of the US, Europe and Chile.
const MONDAY = new Date(2026, 2, 2, 21, 30);
const at = (n: number) => addDays(MONDAY, n);

/** Practise on these day numbers (0 = that Monday) through the real rule. */
function practise(days: number[], start: StreakState = { streak: 0, lastActiveDay: null, activeDays: {} }): StreakState {
  return days.reduce<StreakState>((s, n) => {
    const day = dayString(at(n));
    return { streak: streakAfterToday(s, at(n)), lastActiveDay: day, activeDays: { ...s.activeDays, [day]: { lessons: 1 } } };
  }, start);
}

describe("coming back", () => {
  test("three days off or more is a pause; it settles for a week after the first session", () => {
    const s = practise([0, 1]);
    expect(returning(s, at(1))).toBeNull();
    expect(returning(s, at(4))).toBeNull(); // two days off
    expect(returning(s, at(5))).toBe("back"); // three
    expect(returning(s, at(90))).toBe("back");
    const back = practise([5], s);
    for (const n of [5, 6, 8]) expect(returning(back, at(n))).toBe("settling");
    expect(returning(practise([6, 7, 8, 9, 10, 11, 12], back), at(12))).toBeNull();
  });

  test("somebody who never practised, or has just begun, is not coming back", () => {
    expect(returning({ lastActiveDay: null, activeDays: {} }, at(0))).toBeNull();
    expect(returning(practise([0]), at(0))).toBeNull();
  });

  test("days practised in the last 30, today included", () => {
    const s = practise([0, 1, 2, 29, 30]);
    expect(daysPractised(s, at(30))).toBe(4); // day 0 is 31 days back
    expect(daysPractised(s, at(29))).toBe(4);
    expect(daysPractised(s, at(200))).toBe(0);
  });
});

describe("gentle streak", () => {
  test("every day counts once, however often one practises", () => {
    expect(practise([0, 1, 2]).streak).toBe(3);
    expect(practise([0, 0, 1, 1]).streak).toBe(2);
  });

  test("two days off in a week are free, together or apart", () => {
    expect(practise([0, 3, 4]).streak).toBe(3);
    expect(practise([0, 2, 4]).streak).toBe(3);
  });

  test("a third day off in the same week ends the run", () => {
    expect(practise([0, 2, 4, 6]).streak).toBe(1);
    expect(practise([0, 4]).streak).toBe(1);
  });

  test("each week has its own two days: a weekend and the next Monday and Tuesday", () => {
    // Friday (4), then Wednesday (9): Saturday and Sunday off, Monday and Tuesday off.
    expect(practise([0, 1, 2, 3, 4, 9]).streak).toBe(6);
    expect(practise([0, 1, 2, 3, 4, 10]).streak).toBe(1);
  });

  test("days before the run began are not days off", () => {
    // The first session ever on a Friday: Saturday and Sunday are still free.
    const s = practise([4]);
    expect(streakStatus(s, at(4))).toEqual({ kind: "running", days: 1, doneToday: true, restLeft: 2 });
    expect(streakStatus(s, at(7)).kind).toBe("running");
  });

  test("a run that broke inside the week starts with its two days again", () => {
    // Monday, then Friday (three days off: a new run), then Sunday.
    expect(practise([0, 4, 6]).streak).toBe(2);
  });

  test("what the screen says while away: running, days left, then resting with the run kept", () => {
    const s = practise([0, 1, 2]);
    expect(streakStatus(s, at(3))).toEqual({ kind: "running", days: 3, doneToday: false, restLeft: 2 });
    expect(streakStatus(s, at(4))).toEqual({ kind: "running", days: 3, doneToday: false, restLeft: 1 });
    expect(streakStatus(s, at(5))).toEqual({ kind: "running", days: 3, doneToday: false, restLeft: 0 });
    expect(streakStatus(s, at(6))).toEqual({ kind: "resting", days: 3 });
    expect(streakStatus(s, at(300))).toEqual({ kind: "resting", days: 3 });
  });

  test("a long run is not cut by history that was pruned", () => {
    const s = { streak: 200, lastActiveDay: dayString(at(8)), activeDays: { [dayString(at(7))]: { sessions: 1 }, [dayString(at(8))]: { lessons: 1 } } };
    expect(streakAfterToday(s, at(9))).toBe(201);
  });

  test("a clock set back changes nothing; nobody yet has nothing", () => {
    const s = practise([0, 1, 2]);
    expect(streakAfterToday(s, at(1))).toBe(3);
    expect(streakStatus({ streak: 0, lastActiveDay: null, activeDays: {} }, at(0))).toEqual({ kind: "none" });
  });

  test("no clock change moves a day, all year", () => {
    let s = practise([0]);
    for (let n = 1; n < 365; n++) s = practise([n], s);
    expect(s.streak).toBe(365);
    expect(daysAway(s.lastActiveDay, at(367))).toBe(3);
    expect(daysAway(null, at(0))).toBeNull();
  });
});

test("a day history that does not add up never gives fewer than no days off", () => {
  const saturday = dayString(at(5));
  const status = streakStatus({ streak: 10, lastActiveDay: saturday, activeDays: { [saturday]: { lessons: 1 } } }, at(5));
  expect(status).toMatchObject({ kind: "running", restLeft: 0 });
});
