import { useState } from "react";
import { RefreshControl } from "react-native";

import { useTheme } from "@/theme/theme";

/**
 * Tirer pour rafraîchir. La roue ne tourne que si on a tiré : les données relues toutes seules
 * (après une case cochée, au retour sur l'écran) restent silencieuses.
 */
export function usePullToRefresh(refreshing: boolean, onRefresh?: () => void) {
  const { colors } = useTheme();
  const [pulled, setPulled] = useState(false);
  const [was, setWas] = useState(refreshing);
  if (was !== refreshing) {
    setWas(refreshing);
    if (!refreshing) setPulled(false);
  }
  return onRefresh ? (
    <RefreshControl
      refreshing={pulled && refreshing}
      onRefresh={() => {
        setPulled(true);
        onRefresh();
      }}
      tintColor={colors.accent}
      colors={[colors.accent]}
    />
  ) : undefined;
}
