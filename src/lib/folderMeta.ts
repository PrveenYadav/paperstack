import {
  Folder,
  Briefcase,
  BookOpen,
  Code2,
  Sparkles,
  Layers,
  GraduationCap,
  Heart,
  Globe,
  Archive,
  Terminal,
  Cpu,
  Database,
  Server,
  Cloud,
  FileText,
  FileCode2,
  PenTool,
  Palette,
  Camera,
  Image as ImageIcon,
  Video,
  Music,
  Headphones,
  Mic,
  Compass,
  Map,
  Plane,
  Home,
  Building2,
  Landmark,
  Wallet,
  CreditCard,
  TrendingUp,
  BarChart3,
  PieChart,
  Calendar,
  Clock,
  CheckSquare,
  Target,
  Flag,
  Bookmark,
  Star,
  Zap,
  Flame,
  Lightbulb,
  Rocket,
  Shield,
  Lock,
  Key,
  Wrench,
  Settings,
} from "lucide-react";
import type React from "react";

export const FOLDER_ICONS = [
  { id: "folder", label: "Folder", Icon: Folder },
  { id: "briefcase", label: "Work", Icon: Briefcase },
  { id: "book", label: "Study", Icon: BookOpen },
  { id: "code", label: "Code", Icon: Code2 },
  { id: "terminal", label: "Terminal", Icon: Terminal },
  { id: "cpu", label: "Hardware", Icon: Cpu },
  { id: "database", label: "Database", Icon: Database },
  { id: "server", label: "Server", Icon: Server },
  { id: "cloud", label: "Cloud", Icon: Cloud },
  { id: "sparkles", label: "Ideas", Icon: Sparkles },
  { id: "lightbulb", label: "Insights", Icon: Lightbulb },
  { id: "rocket", label: "Launch", Icon: Rocket },
  { id: "zap", label: "Quick", Icon: Zap },
  { id: "flame", label: "Hot", Icon: Flame },
  { id: "layers", label: "Projects", Icon: Layers },
  { id: "grad", label: "Courses", Icon: GraduationCap },
  { id: "filetext", label: "Docs", Icon: FileText },
  { id: "filecode", label: "Snippets", Icon: FileCode2 },
  { id: "pentool", label: "Design", Icon: PenTool },
  { id: "palette", label: "Art", Icon: Palette },
  { id: "camera", label: "Photos", Icon: Camera },
  { id: "image", label: "Media", Icon: ImageIcon },
  { id: "video", label: "Videos", Icon: Video },
  { id: "music", label: "Music", Icon: Music },
  { id: "headphones", label: "Audio", Icon: Headphones },
  { id: "mic", label: "Podcast", Icon: Mic },
  { id: "heart", label: "Personal", Icon: Heart },
  { id: "home", label: "Home", Icon: Home },
  { id: "building", label: "Office", Icon: Building2 },
  { id: "landmark", label: "Legal", Icon: Landmark },
  { id: "globe", label: "Web", Icon: Globe },
  { id: "compass", label: "Explore", Icon: Compass },
  { id: "map", label: "Places", Icon: Map },
  { id: "plane", label: "Travel", Icon: Plane },
  { id: "wallet", label: "Finance", Icon: Wallet },
  { id: "card", label: "Billing", Icon: CreditCard },
  { id: "trending", label: "Growth", Icon: TrendingUp },
  { id: "barchart", label: "Metrics", Icon: BarChart3 },
  { id: "piechart", label: "Reports", Icon: PieChart },
  { id: "calendar", label: "Schedule", Icon: Calendar },
  { id: "clock", label: "Time", Icon: Clock },
  { id: "check", label: "Tasks", Icon: CheckSquare },
  { id: "target", label: "Goals", Icon: Target },
  { id: "flag", label: "Milestones", Icon: Flag },
  { id: "bookmark", label: "Saved", Icon: Bookmark },
  { id: "star", label: "Featured", Icon: Star },
  { id: "shield", label: "Security", Icon: Shield },
  { id: "lock", label: "Private", Icon: Lock },
  { id: "key", label: "Keys", Icon: Key },
  { id: "wrench", label: "Tools", Icon: Wrench },
  { id: "settings", label: "Config", Icon: Settings },
  { id: "archive", label: "Archive", Icon: Archive },
] as const;

export const FOLDER_COLORS = [
  "#5b5ce2",
  "#10b981",
  "#f43f5e",
  "#f59e0b",
  "#8b5cf6",
  "#0ea5e9",
  "#71717a",
];

export function parseFolderStyle(raw?: string | null): {
  color: string;
  iconId: string;
} {
  if (!raw) return { color: "#5b5ce2", iconId: "folder" };
  const [color, iconId] = raw.split("|");
  return {
    color: color || "#5b5ce2",
    iconId: iconId || "folder",
  };
}

export function serializeFolderStyle(color: string, iconId: string): string {
  return `${color || "#5b5ce2"}|${iconId || "folder"}`;
}

export function getFolderIconComponent(
  iconId: string
): React.ComponentType<{ className?: string; style?: React.CSSProperties }> {
  return FOLDER_ICONS.find((i) => i.id === iconId)?.Icon ?? Folder;
}
