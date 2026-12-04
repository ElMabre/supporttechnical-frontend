import {
  Cpu,
  Desktop,
  DeviceMobile,
  GameController,
  Keyboard,
  Laptop,
} from "@phosphor-icons/react/dist/ssr";
import type { EquipmentCategory } from "@/lib/domain/enums";

interface EquipmentCategoryIconProps {
  category: EquipmentCategory;
  className?: string;
}

export function EquipmentCategoryIcon({
  category,
  className = "size-5 shrink-0",
}: EquipmentCategoryIconProps) {
  switch (category) {
    case "PC_DESKTOP":
      return <Desktop className={className} weight="regular" aria-hidden="true" />;
    case "NOTEBOOK":
      return <Laptop className={className} weight="regular" aria-hidden="true" />;
    case "CONSOLE":
      return (
        <GameController className={className} weight="regular" aria-hidden="true" />
      );
    case "PERIPHERAL":
      return <Keyboard className={className} weight="regular" aria-hidden="true" />;
    case "MOBILE":
      return (
        <DeviceMobile className={className} weight="regular" aria-hidden="true" />
      );
    case "OTHER":
    default:
      return <Cpu className={className} weight="regular" aria-hidden="true" />;
  }
}
