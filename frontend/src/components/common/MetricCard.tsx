import type { IconName } from "../../types";
import { Icon } from "./Icon";

export function MetricCard({
  label,
  value,
  trend,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  trend: string;
  icon: IconName;
  tone?: string;
}) {
  return (
    <div className="metric-card">
      <div className={`metric-icon tone-${tone}`}>
        <Icon name={icon} size={20} />
      </div>
      <div className="metric-top">
        <span>{label}</span>
        <button title="Options">
          <Icon name="more" size={17} />
        </button>
      </div>
      <strong>{value}</strong>
      <p>
        <b className={trend.startsWith("+") ? "positive" : trend.startsWith("-") ? "negative" : ""}>
          {trend}
        </b>{" "}
        vs. semestre précédent
      </p>
    </div>
  );
}
