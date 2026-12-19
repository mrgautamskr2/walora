import { Loader2 } from 'lucide-react';

export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`spin${className ? ` ${className}` : ''}`} aria-hidden="true" />;
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="page-loader" role="status">
      <div className="page-loader__ring" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function Skeleton({ width, height = 14, radius = 8, className = '', style }) {
  return (
    <span
      className={`skeleton${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  );
}

export default function Loader({ label = '', fullPage = false, size = 22 }) {
  if (fullPage) return <PageLoader label={label || 'Loading...'} />;
  return (
    <div className="loader-inline" role="status">
      <Loader2 size={size} className="spin" aria-hidden="true" />
      {label && <span>{label}</span>}
    </div>
  );
}
