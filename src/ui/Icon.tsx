import React from 'react';
import type { LucideProps } from 'lucide-react-native';
import { Circle, Path, Svg, Text as SvgText } from 'react-native-svg';

import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import AtSign from 'lucide-react-native/icons/at-sign';
import Bell from 'lucide-react-native/icons/bell';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import CheckCheck from 'lucide-react-native/icons/check-check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Compass from 'lucide-react-native/icons/compass';
import Copy from 'lucide-react-native/icons/copy';
import Dices from 'lucide-react-native/icons/dices';
import Download from 'lucide-react-native/icons/download';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import Eye from 'lucide-react-native/icons/eye';
import Film from 'lucide-react-native/icons/film';
import Heart from 'lucide-react-native/icons/heart';
import IdCard from 'lucide-react-native/icons/id-card';
import Images from 'lucide-react-native/icons/images';
import Info from 'lucide-react-native/icons/info';
import Languages from 'lucide-react-native/icons/languages';
import LogIn from 'lucide-react-native/icons/log-in';
import LogOut from 'lucide-react-native/icons/log-out';
import MessageCircle from 'lucide-react-native/icons/message-circle';

import Moon from 'lucide-react-native/icons/moon';
import Pause from 'lucide-react-native/icons/pause';
import NotebookText from 'lucide-react-native/icons/notebook-text';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Reply from 'lucide-react-native/icons/reply';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Settings from 'lucide-react-native/icons/settings';
import SquarePen from 'lucide-react-native/icons/square-pen';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Sun from 'lucide-react-native/icons/sun';
import SunMoon from 'lucide-react-native/icons/sun-moon';
import Users from 'lucide-react-native/icons/users';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';

import { useTheme } from '@/design/theme';

/** Small dove mark used as an icon in settings / about rows. */
function DoveGlyph({ size = 20, color = 'currentColor' }: LucideProps) {
  const c = String(color ?? 'currentColor');
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 12a9 9 0 0 1 9 9c2 0 4-1 5.5-2.5L17 18" />
      <Path d="M12 3c0 1.1-0.9 2-2 2s-2-0.9-2-2" />
      <Circle cx="8" cy="8" r="1" fill={c} />
    </Svg>
  );
}

/**
 * The only hand-drawn glyph in the set. Lucide has no GIF mark, and a
 * wordmark reads better at 24px than a guessed pictogram. Drawn as plain
 * letters — an outlined box inside a circular button turned into noise.
 */
function GifGlyph({ size = 24, color = 'currentColor' }: LucideProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <SvgText
        x={12}
        y={15.6}
        fill={String(color)}
        fontSize={11}
        fontWeight="700"
        textAnchor="middle"
        letterSpacing={0.4}
      >
        GIF
      </SvgText>
    </Svg>
  );
}

/**
 * Semantic icon names, so Lucide's vocabulary lives in one file instead of
 * eleven screens. Adding an icon means adding one line here.
 */
const ICONS = {
  chat: MessageCircle,
  dove: DoveGlyph,
  people: Users,
  settings: Settings,
  search: Search,
  close: X,
  play: Play,
  pause: Pause,
  film: Film,
  gif: GifGlyph,
  chevronRight: ChevronRight,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  check: CircleCheck,
  tick: Check,
  ticks: CheckCheck,
  dice: Dices,
  eye: Eye,
  bell: Bell,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  arrowLeft: ArrowLeft,
  seekBack: RotateCcw,
  seekForward: RotateCw,
  send: Send,
  video: Video,
  compass: Compass,
  translate: Languages,
  reply: Reply,
  copy: Copy,
  images: Images,
  camera: Camera,
  notes: NotebookText,
  logOut: LogOut,
  logIn: LogIn,
  info: Info,
  heart: Heart,
  more: Ellipsis,
  download: Download,
  refresh: RefreshCw,
  edit: SquarePen,
  trash: Trash2,
  pencil: Pencil,
  idCard: IdCard,
  atSign: AtSign,
  plus: Plus,
  themeAuto: SunMoon,
  themeLight: Sun,
  themeDark: Moon,
} satisfies Record<string, React.ComponentType<LucideProps>>;

export type IconName = keyof typeof ICONS;

type Props = Omit<LucideProps, 'name'> & {
  name: IconName;
  /** Selected state: accent colour and a heavier stroke. */
  active?: boolean;
};

export function Icon({ name, size = 22, color, active, strokeWidth, ...rest }: Props) {
  const t = useTheme();
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      color={color ?? (active ? t.colors.accent : t.colors.textSecondary)}
      strokeWidth={strokeWidth ?? (active ? 2 : 1.5)}
      {...rest}
    />
  );
}
