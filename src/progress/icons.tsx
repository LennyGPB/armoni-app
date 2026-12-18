import Svg, { Path } from "react-native-svg";

import type { IconComponent } from "@/ui/icons";

/** Icônes du web absentes de ui/icons (mêmes tracés que fluid-web). */
function line(d: string): IconComponent {
  const Icon: IconComponent = ({ size = 22, color, strokeWidth = 1.8 }) => (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={d} />
    </Svg>
  );
  return Icon;
}

export const StarIcon = line(
  "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z",
);
export const SparkIcon = line(
  "M12 4.5c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6zM18.5 16.5c.2 1.2.8 1.8 2 2-1.2.2-1.8.8-2 2-.2-1.2-.8-1.8-2-2 1.2-.2 1.8-.8 2-2z",
);
export const HistoryIcon = line(
  "M4 12a8 8 0 1 0 2.4-5.7M4 4.5v3.8h3.8M12 8v4.5l3 2",
);
