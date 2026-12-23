/** The Licenses screen credits every outside source whose sound files are in the app: CC BY asks for it. */
import { render, screen } from "@testing-library/react-native";
import React from "react";

import LicensesScreen from "../src/app/licenses";
import attributions from "../src/content/attributions.json";

const shipped = attributions.sources.filter(
  (s) => s.covers.some((c) => /^assets\/audio\/[a-z-]+\/$/.test(c)) && !/^(upstream|original|acceptance)/.test(s.id)
);

test("every voice and recording in the app is credited on the screen", async () => {
  await render(<LicensesScreen />);
  expect(shipped.map((s) => s.id)).toContain("zeroth-korean");
  for (const s of shipped) expect([s.id, screen.queryByTestId(`licenses-audio-${s.id}`) !== null]).toEqual([s.id, true]);
  expect(screen.getByText(/Lucas Jo/)).toBeTruthy();
  expect(screen.queryByText(/Piper/)).toBeNull();
});
