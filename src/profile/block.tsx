import type { ReactNode } from "react";
import { Text, View } from "react-native";

/**
 * Bloc du profil (miroir de ProfileBlock + Card, fluid-web) : titre de section et aide au-dessus,
 * puis une carte bulle sur fond surface. `bare` : contenu posé sans carte.
 */
export function ProfileBlock({
  title,
  hint,
  bare = false,
  children,
}: {
  title?: string;
  hint?: string;
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <View className="gap-4">
      {title ? (
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="font-display text-xl tracking-tight text-fg"
          >
            {title}
          </Text>
          {hint ? <Text className="text-sm text-soft">{hint}</Text> : null}
        </View>
      ) : null}
      {bare ? children : <Card>{children}</Card>}
    </View>
  );
}

/** Carte bulle (Card, fluid-web) : fond surface, filet discret, coin bas gauche resserré. */
export function Card({
  padded = true,
  children,
}: {
  padded?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      className={`rounded-[32px] rounded-bl-[10px] border border-fg/8 bg-surface ${padded ? "gap-4 p-6" : "overflow-hidden"}`}
    >
      {children}
    </View>
  );
}
