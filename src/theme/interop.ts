import { cssInterop } from "nativewind";
import Animated from "react-native-reanimated";

/** Les composants animés (Reanimated) acceptent `className` comme les composants natifs. */
cssInterop(Animated.View, { className: "style" });
cssInterop(Animated.Text, { className: "style" });
cssInterop(Animated.ScrollView, { className: "style" });
