/** courses?show=<id> (device flows, flake 2026-11-05): the list opens on that card and the active course does not change. */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { ScrollView } from "react-native";

import { useProgress } from "../src/lib/store";

const layout = (y: number) => ({ nativeEvent: { layout: { x: 0, y, width: 300, height: 80 } } });

test("the linked card is scrolled into view; only a tap switches the course", async () => {
  useProgress.setState({ activeCourseId: "fr-en", onboardingDone: true, themePreference: "light", courses: {} });
  const scrollTo = jest.spyOn(ScrollView.prototype as unknown as { scrollTo: () => void }, "scrollTo").mockImplementation(() => {});
  renderRouter("./src/app", { initialUrl: "/courses?show=ko-vi" });
  await waitFor(() => expect(screen.getByTestId("courses-course-ko-vi")).toBeOnTheScreen());
  fireEvent(screen.getByTestId("courses-course-zh-vi"), "layout", layout(900));
  fireEvent(screen.getByTestId("courses-course-ko-vi"), "layout", layout(812));
  await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 800, animated: false }));
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(useProgress.getState().activeCourseId).toBe("fr-en");
});
