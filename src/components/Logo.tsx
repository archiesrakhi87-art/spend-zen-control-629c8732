import logoAsset from "@/assets/logo.png.asset.json";

interface LogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

export function Logo({ size = 32, className = "", alt = "SpendZen" }: LogoProps) {
  return (
    <img
      src={logoAsset.url}
      alt={alt}
      width={size}
      height={size}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

export function LogoMark({ size = 36, className = "" }: Omit<LogoProps, "alt">) {
  return <Logo size={size} className={className} alt="SpendZen" />;
}
