import { Circle, Path } from "react-native-svg";

import { Base, HomeIcon, ListIcon, type IconComponent } from "@/ui/icons";

import type { AisleKey } from "./model";

/** Un pictogramme par rayon (même trait que src/ui/icons.tsx). */
export const AISLE_ICONS: Record<AisleKey, IconComponent> = {
  produce: (p) => (
    <Base {...p}>
      <Path d="M12 8c-2-1.6-6.5-1.2-6.5 4.2C5.5 16.500 8.500 20 10.300 20c.8 0 1-.5 1.700-.5s.9.5 1.700.5c1.800 0 4.800-3.500 4.800-7.800C18.500 6.800 14 6.400 12 8zM12 8c0-2 .8-3.500 2.500-4.500" />
    </Base>
  ),
  bakery: (p) => (
    <Base {...p}>
      <Path d="M7 11a3.500 3.500 0 0 1 1-6.500h8a3.500 3.500 0 0 1 1 6.500v7.500a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM10.500 10l1.500 2M13 8.500l1.500 2" />
    </Base>
  ),
  meat: (p) => (
    <Base {...p}>
      <Path d="M9 14.500c-2-3 .5-9 5.500-10 4-.8 6 2.500 4.800 6-1.300 4-6.800 6.500-10.300 4zM9 14.500l-3 3M6 17.500a1.700 1.700 0 1 0-1.500 2 1.700 1.700 0 1 0 2.300-1.200" />
    </Base>
  ),
  fish: (p) => (
    <Base {...p}>
      <Path d="M3.500 12c2.500-4 6-5.500 9-5.500 2.500 0 4.300 1.500 5.500 3.300L21 7.500v9l-3-2.300c-1.200 1.800-3 3.300-5.500 3.300-3 0-6.500-1.500-9-5.500zM8 11h.01" />
    </Base>
  ),
  dairy: (p) => (
    <Base {...p}>
      <Path d="M9 4h6v3l2 3.500V19a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-8.500L9 7zM9 7h6M7 14c2-1.300 3.300 1.300 5 0s3-1.300 5 0" />
    </Base>
  ),
  grocery: (p) => (
    <Base {...p}>
      <Path d="M7.500 4.500h9v3h-9zM8 7.500c-1.500 1-2 2-2 3.500v7.500a1.500 1.500 0 0 0 1.500 1.500h9a1.500 1.500 0 0 0 1.500-1.500V11c0-1.500-.5-2.500-2-3.500M6 12h12M6 16h12" />
    </Base>
  ),
  frozen: (p) => (
    <Base {...p}>
      <Path d="M12 3.500v17M4.600 7.800l14.800 8.400M19.400 7.800 4.600 16.200M9.800 5 12 7l2.200-2M9.800 19l2.200-2 2.200 2" />
    </Base>
  ),
  drinks: (p) => (
    <Base {...p}>
      <Path d="M6 5h12l-1.500 14a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM6.700 11h10.600" />
      <Circle cx="10.500" cy="15" r=".4" />
      <Circle cx="13.500" cy="16.500" r=".4" />
    </Base>
  ),
  household: HomeIcon,
  other: ListIcon,
};
