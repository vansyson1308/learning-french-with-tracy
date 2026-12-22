/**
 * Turning the optional AI help on (P5f), for one provider at a time: what leaves the phone, to whom, who pays, how to
 * stop, then the learner's own key. Only in a build with EXPO_PUBLIC_TUTOR=1 (scripts/lib/tutor-gate.js hides this file
 * from every other one). The key stays in a ref until it is in the phone's secure store: it is never React state.
 */
import { Redirect } from "expo-router";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { KeyLeft, tutorClient, useTurnOff, useTutor } from "@/components/tutor/surface";
import { useT } from "@/lib/i18n";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";
import { TUTOR_BUILT } from "@/lib/tutor/flag";
import { hostOf, safeBaseUrl, VENDORS, type SetupProblem, type Vendor } from "@/lib/tutor/remote";

const VENDOR_IDS = Object.keys(VENDORS) as Vendor[];
const FACTS = ["what", "notSent", "who", "pays", "key", "stop"] as const;

function Setup({ vendor }: { vendor: Vendor }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const [baseUrl, setBaseUrl] = useState(VENDORS[vendor].baseUrl);
  const [model, setModel] = useState(VENDORS[vendor].model);
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState<SetupProblem | "store" | null>(null);
  const [saving, setSaving] = useState(false);
  const key = useRef("");

  const address = safeBaseUrl(baseUrl);
  const own = address === VENDORS[vendor].baseUrl;
  const host = address === null ? t("tutor.setup.noHost") : hostOf(address);
  const name = own ? VENDORS[vendor].name : host;
  const turnOn = async () => {
    setSaving(true);
    const wrong = await tutorClient.turnOn({ vendor, baseUrl, model, key: key.current });
    if (wrong === null) key.current = "";
    setProblem(wrong);
    setSaving(false);
  };
  const field = { autoCapitalize: "none", autoCorrect: false, autoComplete: "off", placeholderTextColor: colors.neutral400, style: styles.input } as const;
  return (
    <>
      <View style={styles.card} testID="tutor-disclosure">
        {FACTS.map((fact) => (
          <View key={fact}>
            <Text style={styles.label}>{t(`tutor.fact.${fact}`)}</Text>
            <Text style={styles.text}>{t(`tutor.fact.${fact}Body`, { name, host })}</Text>
          </View>
        ))}
        <Text style={styles.text} testID="tutor-vendor-note">
          {own ? t(VENDORS[vendor].note, { name }) : t("tutor.vendor.other", { host })}
        </Text>
      </View>
      {vendor === "openai" ? (
        <>
          <Text style={styles.label}>{t("tutor.setup.address")}</Text>
          <TextInput
            {...field}
            defaultValue={baseUrl}
            // Another address is another recipient: the learner agrees again.
            onChangeText={(text) => (setBaseUrl(text), setAgreed(false))}
            keyboardType="url"
            accessibilityLabel={t("tutor.setup.address")}
            testID="tutor-address"
          />
          <Text style={styles.small}>{t("tutor.setup.addressHint")}</Text>
        </>
      ) : null}
      <Text style={styles.label}>{t("tutor.setup.model")}</Text>
      <TextInput {...field} defaultValue={model} onChangeText={setModel} accessibilityLabel={t("tutor.setup.model")} testID="tutor-model" />
      <Text style={styles.small}>{t("tutor.setup.modelHint")}</Text>
      <Text style={styles.label}>{t("tutor.setup.key")}</Text>
      <TextInput
        {...field}
        onChangeText={(text) => void (key.current = text)}
        secureTextEntry
        textContentType="none"
        importantForAutofill="no"
        accessibilityLabel={t("tutor.setup.key")}
        testID="tutor-key"
      />
      <Text style={styles.small}>{t("tutor.setup.keyHint")}</Text>
      <View style={styles.row}>
        <Text style={[styles.text, styles.grow]}>{t("tutor.setup.agree", { host })}</Text>
        <Switch value={agreed} onValueChange={setAgreed} disabled={address === null} accessibilityLabel={t("tutor.setup.agree", { host })} testID="tutor-agree" />
      </View>
      {problem ? (
        <Text style={styles.problem} accessibilityLiveRegion="polite" testID="tutor-problem">
          {t(`tutor.problem.${problem}`)}
        </Text>
      ) : null}
      <DuoButton label={t("tutor.setup.turnOn")} disabled={!agreed || saving} onPress={() => void turnOn()} testID="tutor-turn-on" />
    </>
  );
}

export default function TutorScreen() {
  const styles = useStyles();
  const { t } = useT();
  const tutor = useTutor();
  const turnOff = useTurnOff();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  if (!TUTOR_BUILT) return <Redirect href="/" />;
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
      </View>
      <KeyboardAvoidingView style={styles.grow} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" testID="tutor-screen">
          <Text style={styles.title} accessibilityRole="header">
            {t("tutor.title")}
          </Text>
          <Text style={styles.text}>{t("tutor.intro")}</Text>
          {tutor.status === "noVault" ? <Text style={styles.text}>{t("tutor.noVault")}</Text> : null}
          <KeyLeft />
          {tutor.status === "on" ? (
            <View style={styles.card} testID="tutor-on">
              <Text style={styles.text}>{t("tutor.cardOn", { name: tutor.name, host: tutor.host, model: tutor.model })}</Text>
              <DuoButton label={t("tutor.turnOff")} variant="white" onPress={turnOff} testID="tutor-turn-off" />
            </View>
          ) : null}
          {tutor.status === "off" ? (
            <>
              <Text style={styles.label}>{t("tutor.setup.choose")}</Text>
              {VENDOR_IDS.map((id) => (
                <Pressable
                  key={id}
                  onPress={() => setVendor(id)}
                  style={[styles.choice, vendor === id && styles.chosen]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: vendor === id }}
                  testID={`tutor-vendor-${id}`}
                >
                  <Text style={styles.choiceText}>{id === "openai" ? t("tutor.setup.orOther", { name: VENDORS[id].name }) : VENDORS[id].name}</Text>
                </Pressable>
              ))}
              {vendor ? <Setup key={vendor} vendor={vendor} /> : null}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8 },
    body: { padding: 20, gap: 12, paddingBottom: 60 },
    title: { fontSize: 26, fontWeight: "800", color: colors.neutral700 },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    label: { fontSize: 15, lineHeight: 22, fontWeight: "800", color: colors.neutral700 },
    problem: { fontSize: 15, lineHeight: 22, fontWeight: "700", color: colors.wrongText },
    card: { gap: 10, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    choice: { minHeight: 48, justifyContent: "center", padding: 12, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    chosen: { borderColor: colors.skyDark },
    choiceText: { fontSize: 16, lineHeight: 23, fontWeight: "700", color: colors.text },
    input: { minHeight: 48, padding: 12, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface, color: colors.text, fontSize: 16 },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    grow: { flex: 1 },
  })
);
