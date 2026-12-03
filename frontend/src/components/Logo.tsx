import Image from "next/image";
import Link from "next/link";

export function LidLogo({
  height = 40,
  className = "",
  priority = false,
}: {
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/lid-agenda.png"
      alt="LiD Agenda"
      width={Math.round((height * 162) / 133)}
      height={height}
      priority={priority}
      className={className}
      style={{ height, width: "auto" }}
    />
  );
}

export function LidLabelLogo({
  height = 48,
  className = "",
  priority = false,
}: {
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/lid-label-cropped.png"
      alt="LiD Label — Leader, investis pour le Développement"
      width={Math.round((height * 1024) / 542)}
      height={height}
      priority={priority}
      className={className}
      style={{ height, width: "auto" }}
    />
  );
}

export function BrandLink({
  href = "/app",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lid-blue/30"
      aria-label="LiD Agenda — accueil"
    >
      <LidLogo height={compact ? 30 : 38} priority />
    </Link>
  );
}
