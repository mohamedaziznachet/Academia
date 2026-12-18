import type { ReactNode } from "react";
import type { IconName } from "../../types";
import { Icon } from "./Icon";

export function Button({
  children,
  variant = "primary",
  onClick,
  icon,
  disabled = false,
  title,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  onClick?: () => void;
  icon?: IconName;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      className={`button button-${variant}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon && <Icon name={icon} size={16} />} {children}
    </button>
  );
}
