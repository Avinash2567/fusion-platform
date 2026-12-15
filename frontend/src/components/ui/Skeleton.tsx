import clsx from "clsx";

type SkeletonVariant = "text" | "circular" | "rectangular";

interface SkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: "h-4 w-full rounded",
  circular: "size-10 rounded-full",
  rectangular: "min-h-20 w-full rounded-xl",
};

export function Skeleton({
  variant = "rectangular",
  className,
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "animate-pulse bg-slate-200",
        variantClasses[variant],
        className,
      )}
    />
  );
}

export default Skeleton;
