import { Text, View } from "react-native";

export function Pill({ label, tone }: { label: string; tone?: "danger" }) {
  return (
    <View
      className={`rounded-full px-2 py-0.5 ${tone === "danger" ? "bg-danger/12" : "bg-fg/6"}`}
    >
      <Text
        className={`text-xs font-medium ${tone === "danger" ? "text-danger" : "text-muted"}`}
      >
        {label}
      </Text>
    </View>
  );
}
