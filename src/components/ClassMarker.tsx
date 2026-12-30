import type { NodeClass } from '../types/ontology';
import { CLASS_META } from '../utils/ontologyMeta';

interface ClassMarkerProps {
  nodeClass: NodeClass;
  size?: number;
  className?: string;
}

export function ClassMarker({ nodeClass, size = 12, className = '' }: ClassMarkerProps) {
  const meta = CLASS_META[nodeClass];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {meta.shape === 'rect' && (
        <rect x="2" y="2" width="12" height="12" rx="1.5" fill={meta.color} />
      )}
      {meta.shape === 'diamond' && (
        <polygon points="8,1 15,8 8,15 1,8" fill={meta.color} />
      )}
      {meta.shape === 'rounded' && (
        <rect x="1.5" y="3" width="13" height="10" rx="4" fill={meta.color} />
      )}
      {meta.shape === 'circle' && <circle cx="8" cy="8" r="6" fill={meta.color} />}
      {meta.shape === 'pill' && (
        <polygon points="4.5,2 11.5,2 15,8 11.5,14 4.5,14 1,8" fill={meta.color} />
      )}
    </svg>
  );
}
