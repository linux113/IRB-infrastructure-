import { Droplets, Leaf, Users, Wind } from "lucide-react";
const M = { leaf: Leaf, wind: Wind, droplets: Droplets, users: Users };
export default function PillarIcon({ name, size = 22 }: { name: keyof typeof M; size?: number }) {
  const I = M[name]; return <I size={size} strokeWidth={1.7} aria-hidden />;
}
