import React from 'react';
import type { LucideProps } from 'lucide-react-native';
import { Rect, Svg, Text as SvgText } from 'react-native-svg';

import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import AtSign from 'lucide-react-native/icons/at-sign';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import CheckCheck from 'lucide-react-native/icons/check-check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Compass from 'lucide-react-native/icons/compass';
import Dices from 'lucide-react-native/icons/dices';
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
import NotebookText from 'lucide-react-native/icons/notebook-text';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Reply from 'lucide-react-native/icons/reply';
import Search from 'lucide-react-native/icons/search';
import Settings from 'lucide-react-native/icons/settings';
import SquarePen from 'lucide-react-native/icons/square-pen';
import Sun from 'lucide-react-native/icons/sun';
import SunMoon from 'lucide-react-native/icons/sun-moon';
import Users from 'lucide-react-native/icons/users';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';

import { useTheme } from '@/design/theme';

/**
 * The only hand-drawn glyph in the set. Lucide has no GIF mark, and a wordmark
 * in a bordered pill reads better at 24px than a guessed pictogram.
 */
function GifGlyph({ size = 24, color = 'currentColor' }: LucideProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2.5} y={5.5} width={19} height={13} rx={3} fill="none" stroke={color} strokeWidth={1.5} />
      <SvgText
        x={12}
        y={14.6}
        fill={color}
        fontSize={6.4}
        fontWeight="600"
        textAnchor="middle"
        letterSpacing={0.5}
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
  people: Users,
  settings: Settings,
  search: Search,
  close: X,
  play: Play,
  film: Film,
  gif: GifGlyph,
  chevronRight: ChevronRight,
  check: CircleCheck,
  tick: Check,
  ticks: CheckCheck,
  dice: Dices,
  eye: Eye,
  arrowUp: ArrowUp,
  arrowLeft: ArrowLeft,
  video: Video,
  compass: Compass,
  translate: Languages,
  reply: Reply,
  images: Images,
  camera: Camera,
  notes: NotebookText,
  logOut: LogOut,
  logIn: LogIn,
  info: Info,
  heart: Heart,
  edit: SquarePen,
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
