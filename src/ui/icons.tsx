import Svg, { Circle, Path, Rect } from "react-native-svg";

/** Icônes au trait (24×24), couleur via `color`. Décoratives : le libellé est porté par le bouton. */
type IconProps = { size?: number; color: string; strokeWidth?: number };

function Base({
  size = 22,
  color,
  strokeWidth = 1.8,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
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
      {children}
    </Svg>
  );
}

export const HomeIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5.5h-6V20H5a1 1 0 0 1-1-1z" />
  </Base>
);
export const GridIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="7.5" cy="7.5" r="3" />
    <Circle cx="16.5" cy="7.5" r="3" />
    <Circle cx="7.5" cy="16.5" r="3" />
    <Circle cx="16.5" cy="16.5" r="3" />
  </Base>
);
export const BrainIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 5a3 3 0 0 0-5.6-1.5A3 3 0 0 0 4 8a3 3 0 0 0 0 5 3 3 0 0 0 3 4.5A3 3 0 0 0 12 19z" />
    <Path d="M12 5a3 3 0 0 1 5.6-1.5A3 3 0 0 1 20 8a3 3 0 0 1 0 5 3 3 0 0 1-3 4.5A3 3 0 0 1 12 19z" />
  </Base>
);
export const ChartIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 19h16" />
    <Path d="M5 15l4.5-4.5 3 3L19 7" />
  </Base>
);
export const WaveIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 10v4M9 7v10M13 9v6M17 6v12M21 10v4" />
  </Base>
);
export const UserIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="8.5" r="3.5" />
    <Path d="M5 20a7 7 0 0 1 14 0" />
  </Base>
);
export const ArrowRightIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const MailIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="3.5" y="5.5" width="17" height="13" rx="3" />
    <Path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
  </Base>
);

/** Logos (remplis). */
export const AppleLogo = ({ size = 20, color }: IconProps) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={color}
  >
    <Path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" />
  </Svg>
);
export const GoogleLogo = ({ size = 20 }: { size?: number }) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
  >
    <Path
      fill="#4285F4"
      d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"
    />
    <Path
      fill="#34A853"
      d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"
    />
    <Path
      fill="#FBBC05"
      d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z"
    />
    <Path
      fill="#EA4335"
      d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"
    />
  </Svg>
);
