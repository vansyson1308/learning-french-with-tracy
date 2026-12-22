/** A yes/no question before something is removed: the system dialog, or the browser's on web. */
import { Alert, Platform } from "react-native";

export function confirmRemoval(args: { title: string; body: string; yes: string; no: string; onYes: () => void }): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${args.title}\n\n${args.body}`)) args.onYes();
    return;
  }
  Alert.alert(args.title, args.body, [
    { text: args.no, style: "cancel" },
    { text: args.yes, style: "destructive", onPress: args.onYes },
  ]);
}
