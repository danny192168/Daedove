import type { LucideProps } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Download,
  Dices,
  Film,
  Heart,
  IdCard,
  Images,
  Info,
  Languages,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  NotebookText,
  Pencil,
  Play,
  Plus,
  Reply,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SquarePen,
  Sun,
  SunMoon,
  Users,
  Video,
  X,
} from "lucide-react";

/**
 * Semantic icon names, mirroring `src/ui/Icon.tsx` in the app so the same
 * concept is the same Lucide glyph on both surfaces. One file owns the
 * vocabulary; pages never import Lucide directly.
 */
const ICONS = {
  chat: MessageCircle,
  people: Users,
  settings: Settings,
  search: Search,
  close: X,
  play: Play,
  film: Film,
  chevronRight: ChevronRight,
  check: Check,
  dice: Dices,
  arrowRight: ArrowRight,
  arrowLeft: ArrowLeft,
  video: Video,
  compass: Compass,
  copy: Copy,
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
  send: Send,
  download: Download,
  bell: Bell,
  shield: ShieldCheck,
  themeAuto: SunMoon,
  themeLight: Sun,
  themeDark: Moon,
} satisfies Record<string, React.ComponentType<LucideProps>>;

export type IconName = keyof typeof ICONS;

type Props = Omit<LucideProps, "name"> & { name: IconName };

export function Icon({ name, size = 20, strokeWidth = 1.5, ...rest }: Props) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    />
  );
}
