import {
  Building2,
  Droplets,
  FlaskConical,
  Layers,
  Leaf,
  Presentation,
  Wifi,
} from "lucide-react";

export function CategoryIcon({
  icon,
  className = "h-5 w-5",
}: {
  icon: string;
  className?: string;
}) {
  switch (icon) {
    case "presentation":
      return <Presentation className={className} />;
    case "flask-conical":
      return <FlaskConical className={className} />;
    case "droplets":
      return <Droplets className={className} />;
    case "wifi":
      return <Wifi className={className} />;
    case "leaf":
      return <Leaf className={className} />;
    case "building-2":
      return <Building2 className={className} />;
    default:
      return <Layers className={className} />;
  }
}
