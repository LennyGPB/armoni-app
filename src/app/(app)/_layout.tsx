import { Stack } from "expo-router";

import { useTheme } from "@/theme/theme";

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="profile"
        options={{ animation: "slide_from_right" }}
      />
      {/* Le dump : feuille qui monte du bas (verre dépoli sur iOS). */}
      <Stack.Screen
        name="dump"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 32,
        }}
      />
    </Stack>
  );
}
