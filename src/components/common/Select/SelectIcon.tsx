import { memo } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface SelectIconProps {
  icon?: LucideIcon | ReactNode;
}

export const SelectIcon = memo(function SelectIcon({ icon }: SelectIconProps) {
  if (!icon) return null;

  if (typeof icon === 'function') {
    const IconComponent = icon as React.ComponentType<{ size?: number; className?: string }>;
    return <IconComponent size={16} className="inline-block align-middle opacity-70 mr-2" />;
  }

  return <span className="inline-block align-middle opacity-70 mr-2">{icon}</span>;
});
