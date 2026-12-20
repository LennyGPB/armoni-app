import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/** Icônes au trait (24×24), couleur via `color`. Décoratives : le libellé est porté par le bouton. */
type IconProps = {
  size?: number;
  color: string;
  strokeWidth?: number;
  /** Relief : couleur d'une ombre décalée d'un point, sous le trait (même dessin, un seul SVG). */
  shadow?: string;
};

export function Base({
  size = 22,
  color,
  strokeWidth = 1.8,
  shadow,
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
      {shadow ? (
        <G x={24 / size} y={24 / size} stroke={shadow}>
          {children}
        </G>
      ) : null}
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
export const LockIcon = (p: IconProps) => (
  <Base {...p}>
    <Rect x="5" y="10.5" width="14" height="9.5" rx="3" />
    <Path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v1.5" />
  </Base>
);
export const EyeIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <Circle cx="12" cy="12" r="3" />
  </Base>
);
export const EyeOffIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <Circle cx="12" cy="12" r="3" />
    <Path d="M4.5 19.5l15-15" />
  </Base>
);

/** Logos (remplis). */
export const AppleLogo = ({ size = 20, color }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" />
  </Svg>
);
export const GoogleLogo = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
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

// ─── Modules, tons, onboarding ───────────────────────────────

export type IconComponent = (p: IconProps) => React.JSX.Element;

export const BookIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 6.5C10.2 5 7.6 4.5 4.5 4.8v13c3.1-.3 5.7.2 7.5 1.7 1.8-1.5 4.4-2 7.5-1.7v-13c-3.1-.3-5.7.2-7.5 1.7zM12 6.5v13" />
  </Base>
);
export const FoodIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M7 4v7a2 2 0 0 0 2 2v7M11 4v7a2 2 0 0 1-2 2M9 4v5M16.5 20V4c-2 1.2-3 3.6-3 6.5 0 2 1 3 3 3" />
  </Base>
);
export const PlaneIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M10.5 13.5 4 12l-1-1.5 1.5-.5 7 .5L15 6.5a2 2 0 0 1 3 3L14.5 13l.5 7-.5 1.5L13 20.5l-1.5-6.5M7 17l-2.5 2.5" />
  </Base>
);
export const DumbbellIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6.5 7.5v9M4 9.5v5M17.5 7.5v9M20 9.5v5M6.5 12h11" />
  </Base>
);
export const RepeatIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M17 3.5 20 6.5l-3 3M4 11.5V10a3.5 3.5 0 0 1 3.5-3.5H20M7 20.5 4 17.5l3-3M20 12.5V14a3.5 3.5 0 0 1-3.5 3.5H4" />
  </Base>
);
export const WalletIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8H6.5A2.5 2.5 0 0 1 4 7.5zM16 13.75h.01" />
  </Base>
);
export const SmileIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9.5 9.5h.01M14.5 9.5h.01" />
  </Base>
);
export const BoltIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />
  </Base>
);
export const LeafIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7" />
  </Base>
);
export const ListIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9 6.5h10M9 12h10M9 17.5h10M5 6.5h.01M5 12h.01M5 17.5h.01" />
  </Base>
);
export const SunIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="4" />
    <Path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Base>
);
export const MoonIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />
  </Base>
);
/** Réglages : deux curseurs. */
export const SlidersIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 8h7M17 8h3M4 16h3M13 16h7" />
    <Circle cx="14" cy="8" r="3" />
    <Circle cx="10" cy="16" r="3" />
  </Base>
);
export const CheckIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);
export const ArrowLeftIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M19 12H5M11 6l-6 6 6 6" />
  </Base>
);
export const SearchIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="11" cy="11" r="6.5" />
    <Path d="m16 16 4 4" />
  </Base>
);
export const PlusIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 5v14M5 12h14" />
  </Base>
);
export const ChevronDownIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="m6 9 6 6 6-6" />
  </Base>
);
export const MinusIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 12h14" />
  </Base>
);
export const CloseIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6 6l12 12M18 6 6 18" />
  </Base>
);
export const PencilIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M14.5 5.5l4 4M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z" />
  </Base>
);
export const HeartIcon = ({
  filled = false,
  ...p
}: IconProps & { filled?: boolean }) => (
  <Base {...p}>
    <Path
      d="M12 19.5C7 16 4 13 4 9.500A4.200 4.200 0 0 1 12 7.700 4.200 4.200 0 0 1 20 9.500C20 13 17 16 12 19.500z"
      fill={filled ? p.color : "none"}
    />
  </Base>
);
export const TimerIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="13.5" r="7" />
    <Path d="M12 9.500v4l2.500 1.500M9.500 3.500h5" />
  </Base>
);
export const SparkIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 4.5c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6zM18.5 16.5c.2 1.2.8 1.8 2 2-1.2.2-1.8.8-2 2-.2-1.2-.8-1.8-2-2 1.2-.2 1.8-.8 2-2z" />
  </Base>
);
export const BellIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />
  </Base>
);
export const GlobeIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="8" />
    <Path d="M4 12h16M12 4c2.4 2.3 3.5 5 3.5 8s-1.100 5.700-3.500 8c-2.400-2.300-3.500-5-3.500-8s1.100-5.700 3.500-8z" />
  </Base>
);
export const PaletteIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 4a8 8 0 1 0 0 16c1.500 0 2-1 1.500-2.200-.5-1.300.3-2.300 1.700-2.300H17a3 3 0 0 0 3-3C20 7.700 16.400 4 12 4z" />
    <Path d="M8 12v.01M10 8.200v.01M14.500 8.200v.01" />
  </Base>
);
export const TargetIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="8" />
    <Circle cx="12" cy="12" r="3.500" />
  </Base>
);

/** Patte (Animaux). */
export const PawIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 11.800c-2.900 0-5.700 2.900-5.700 5.200 0 1.800 1.300 2.800 2.800 2.800 1.100 0 1.900-.6 2.900-.6s1.800.6 2.900.6c1.500 0 2.800-1 2.800-2.800 0-2.300-2.800-5.200-5.700-5.200z" />
    <Circle cx="4.800" cy="10.800" r="1.700" />
    <Circle cx="9" cy="5.900" r="1.900" />
    <Circle cx="15" cy="5.900" r="1.900" />
    <Circle cx="19.200" cy="10.800" r="1.700" />
  </Base>
);
/** Fleur de lotus (Mental). */
export const LotusIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 5c2.200 2.200 3.200 4.600 3.200 7s-1 4.600-3.200 6.500c-2.200-1.900-3.200-4.100-3.200-6.500S9.800 7.200 12 5z" />
    <Path d="M7 9.500C5.800 9.200 4.700 9.300 3.500 9.800c.4 4.900 3.500 8.200 8.500 8.700 5-.5 8.100-3.800 8.500-8.700-1.200-.5-2.300-.6-3.500-.3" />
  </Base>
);
/** Deux cœurs (Couple). */
export const CoupleIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9.500 18.500C5.800 15.800 3.500 13.500 3.500 10.700a3.200 3.200 0 0 1 6-1.500 3.200 3.200 0 0 1 6 1.500c0 2.800-2.300 5.100-6 7.800z" />
    <Path d="M14.500 6.300a2.700 2.700 0 0 1 2.700-.9 2.900 2.900 0 0 1 3.300 2.900c0 2-1.200 3.700-3 5.400" />
  </Base>
);
export const WindIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M3.500 9.500h10a2.600 2.600 0 1 0-2.500-3.300M3.500 13h14.300a2.600 2.600 0 1 1-2.500 3.300M3.500 16.500h6.800a2 2 0 1 1-1.900 2.600" />
  </Base>
);
export const CupIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 9.500h11.500v5a4.500 4.500 0 0 1-4.500 4.500H9.500A4.500 4.500 0 0 1 5 14.500zM16.500 11h1.200a2.300 2.300 0 0 1 0 4.600h-1.300M8.500 4.500v2M12.500 4.500v2" />
  </Base>
);
export const PhoneIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9 3.500h6a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM11 17.500h2" />
  </Base>
);
export const SyringeIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="m15.500 4 4.500 4.500M17.700 6.300 15 9M11.500 5.500l7 7M12.500 6.500 6 13v5h5l6.500-6.500M6 18l-2.500 2.500M9.500 12.500l2 2" />
  </Base>
);
export const PillIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5.500 18.500a4 4 0 0 1 0-5.700l7.300-7.300a4 4 0 0 1 5.700 5.700l-7.300 7.300a4 4 0 0 1-5.700 0zM9.200 9.200l5.600 5.600" />
  </Base>
);
export const CrossIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9.500 4.500h5v5h5v5h-5v5h-5v-5h-5v-5h5z" />
  </Base>
);
export const ShieldIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M12 4 5.500 6.500V12c0 4 2.700 6.700 6.500 8 3.800-1.300 6.500-4 6.500-8V6.500z" />
  </Base>
);
export const ScissorsIcon = (p: IconProps) => (
  <Base {...p}>
    <Circle cx="6.500" cy="7" r="2.500" />
    <Circle cx="6.500" cy="17" r="2.500" />
    <Path d="M8.600 8.400 19.500 16M8.600 15.600 19.500 8" />
  </Base>
);
export const GiftIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 11.500h14V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM4 8h16v3.500H4zM12 8v12M12 8C9 8 7.500 6.900 7.500 5.600 7.500 3.300 11 3.600 12 8zM12 8c3 0 4.500-1.100 4.500-2.400C16.500 3.300 13 3.600 12 8z" />
  </Base>
);
export const CameraIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16.400a3.400 3.400 0 1 0 0-6.800 3.400 3.400 0 0 0 0 6.800z" />
  </Base>
);
export const PictureIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M7 4.500h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM9 11a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM4.500 17.500 9 13.500l3 2.500 3.500-3.500 4 4" />
  </Base>
);
export const CalendarIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M6 6h12a1.500 1.500 0 0 1 1.500 1.500V18a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 18V7.500A1.500 1.500 0 0 1 6 6zM4.500 10.500h15M8.500 4v3.500M15.500 4v3.500" />
  </Base>
);
export const CatIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5.500 4.500 9 7.200a9 9 0 0 1 6 0l3.500-2.700v8.300c0 4-2.800 6.700-6.500 6.700s-6.500-2.700-6.500-6.700zM9.500 12v.01M14.500 12v.01M12 14.700l-1.200 1.200M12 14.700l1.200 1.200" />
  </Base>
);
export const RabbitIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M9.500 10.800C7.800 8.500 7 3.500 8.800 3.500c1.700 0 2.500 3.500 2.700 6.300h1c.2-2.800 1-6.300 2.700-6.300 1.800 0 1 5-.7 7.300 1.800 1 3 2.600 3 4.700 0 3-2.500 5-5.500 5s-5.500-2-5.500-5c0-2.100 1.200-3.700 3-4.700zM10 15v.01M14 15v.01M12 17v.8" />
  </Base>
);
export const BirdIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M18.500 8.500 21 9.800l-2.500 1c0 4.700-3 7.700-7.500 7.700H4.500L9 14.500c-1-3.500.2-6.500 2.500-8.300 3-2.200 7-.8 7 2.300zM15 8.500v.01M11 18.500V21M14 18v3" />
  </Base>
);
export const FishIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M3.500 12c2.500-4 5.700-6 9-6 2.600 0 4.700 1.200 6 3.200L21 7v10l-2.500-2.200c-1.300 2-3.400 3.200-6 3.200-3.300 0-6.500-2-9-6zM8.500 11v.01" />
  </Base>
);
export const GlassIcon = (p: IconProps) => (
  <Base {...p}>
    <Path d="M5 5h14l-7 8zM12 13v6.500M8.500 19.500h7" />
  </Base>
);
