import { Headphones, LayoutGrid, PlugZap, RefreshCcw, ShieldCheck, Smartphone, Tablet, Watch, type LucideProps } from "lucide-react";

// categories.icon stores one of these names (set from admin); unknown → grid icon
const icons = {
  smartphone: Smartphone,
  refurbished: RefreshCcw,
  tablet: Tablet,
  watch: Watch,
  headphones: Headphones,
  charger: PlugZap,
  shield: ShieldCheck,
};

export function CategoryIcon({ icon, ...props }: { icon: string | null } & LucideProps) {
  const Icon = icons[icon as keyof typeof icons] ?? LayoutGrid;
  return <Icon strokeWidth={1.5} aria-hidden {...props} />;
}
