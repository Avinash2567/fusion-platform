import type { ReactNode } from "react";
import clsx from "clsx";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={clsx(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 text-slate-400">
        {icon ?? <Inbox aria-hidden="true" className="size-10" />}
      </div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-sm text-slate-600">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}

export default EmptyState;
