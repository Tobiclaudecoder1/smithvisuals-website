import {
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  Globe2,
  Heart,
  Info,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Sparkles,
  Star,
  Trophy,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";

/** Maps the curated info-rail icon names to their Lucide components. */
export const INFO_RAIL_ICON_MAP: Record<string, LucideIcon> = {
  Sparkles,
  Globe2,
  Clock,
  Calendar,
  MapPin,
  Vote,
  Megaphone,
  Flag,
  Users,
  Info,
  Phone,
  Mail,
  CheckCircle2,
  Star,
  Heart,
  Trophy,
};

export function resolveInfoRailIcon(name: string): LucideIcon {
  return INFO_RAIL_ICON_MAP[name] ?? Info;
}
