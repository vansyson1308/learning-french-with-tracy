import { useLocalSearchParams } from "expo-router";
import React, { useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useT } from "@/lib/i18n";
import { CloseButton } from "@/components/close-button";
import { Flag } from "@/components/flag";
import { exitScreen } from "@/lib/navigation";
import { orderedCoursesFor } from "@/lib/content";
import { courseProfile } from "@/lib/course-profile";
import { loadCourse } from "@/lib/course-bundle";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";

export default function CoursesScreen() {
  const styles = useStyles();
  const { t, lang, languageName } = useT();
  const { activeCourseId, setActiveCourse, courses } = useProgress();
  // courses?show=<courseId>: that card is scrolled to the top of the list. The link never switches the course by itself.
  const { show } = useLocalSearchParams<{ show?: string }>();
  const scroll = useRef<ScrollView>(null);
  const all = orderedCoursesFor(lang);
  // P3d/P4a: courses hidden from onboarding (standalone, retired basic packs) are listed last, under their own heading.
  const list = all.filter((c) => courseProfile(c.id).hiddenFromOnboarding !== true);
  const others = all.filter((c) => courseProfile(c.id).hiddenFromOnboarding === true);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
        <Text style={styles.title}>{t("courses.title")}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.body}>
        <Text style={styles.subtitle}>{t("courses.subtitle")}</Text>
        {[...list, ...others].map((course, index) => {
          const prog = courses[course.id];
          const lessonsDone = prog
            ? Object.keys(prog.completedLessons).length
            : 0;
          const active = course.id === activeCourseId;
          const name = languageName(courseProfile(course.id).targetCode, course.targetLanguage);
          return (
            <React.Fragment key={course.id}>
            {index === list.length && others.length > 0 ? (
              <View style={styles.otherHeader} testID="courses-other">
                <Text style={styles.otherTitle}>{t("courses.otherTitle")}</Text>
                <Text style={styles.meta}>{t("courses.otherBody")}</Text>
              </View>
            ) : null}
            <Pressable
              testID={`courses-course-${course.id}`}
              onLayout={
                course.id === show
                  ? (event) => {
                      const { y } = event.nativeEvent.layout;
                      // After the commit that lays the list out, when the scroll view knows its content height.
                      requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: false }));
                    }
                  : undefined
              }
              onPress={() => {
                // P3g: load the course bundle before switching, so no screen renders without it.
                void loadCourse(course.id).then(() => {
                  setActiveCourse(course.id);
                  exitScreen();
                });
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t("courses.cardLabel", { language: name, done: lessonsDone, total: course.lessonCount, active: active ? "yes" : "no" })}
              style={[styles.card, active && styles.cardActive]}
            >
              <Flag courseId={course.id} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.langName}>{name}</Text>
                <Text style={styles.meta}>
                  {t("courses.meta", { done: lessonsDone, total: course.lessonCount, units: course.unitCount })}
                </Text>
                <Text style={styles.meta}>
                  {t("courses.nativeLine", { language: languageName(course.nativeCode, course.nativeLanguage, "native") })}
                </Text>
              </View>
              {active ? <Text style={styles.activeBadge}>{t("courses.active")}</Text> : null}
            </Pressable>
            </React.Fragment>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: colors.neutral200,
  },
  title: { fontSize: 17, fontWeight: "800", color: colors.neutral700 },
  body: { padding: 20, gap: 12, paddingBottom: 60 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 4 },
  otherHeader: { marginTop: 12, gap: 2 },
  otherTitle: { fontSize: 15, fontWeight: "800", color: colors.neutral700 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 2,
    borderColor: colors.neutral200,
    borderRadius: radius.xl,
    padding: 16,
  },
  cardActive: { borderColor: colors.green, backgroundColor: colors.greenLight + "18" },
  langName: { fontSize: 18, fontWeight: "800", color: colors.neutral700 },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  activeBadge: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.green,
    textTransform: "uppercase",
  },
}));
