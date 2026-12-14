import { Tabs } from "expo-router";

import { TabBar } from "@/ui/tab-bar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "shift",
        sceneStyle: { backgroundColor: "transparent" },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="modules" />
      <Tabs.Screen name="brain" />
      <Tabs.Screen name="progress" />
    </Tabs>
  );
}
