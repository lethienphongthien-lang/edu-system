import { useId } from "react";

/** Logo Phòng thí nghiệm ảo: bình tam giác chứa dung dịch và bọt khí. Màu đặc, không gradient. */
export function Logo({ size = 40 }: { size?: number }) {
  const id = useId();
  const flask = "M19.5 9h9v10.5l9.6 15.6c1.5 2.5-.3 5.4-3.2 5.4H13.1c-2.9 0-4.7-2.9-3.2-5.4l9.6-15.6z";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Virtual Lab" className="logo-mark">
      <defs>
        <clipPath id={id}>
          <path d={flask} />
        </clipPath>
      </defs>
      <rect width="48" height="48" rx="12" fill="#4f46e5" />
      <path d={flask} fill="#fff" />
      <rect x="9" y="28" width="30" height="14" fill="#f472b6" clipPath={`url(#${id})`} />
      <rect x="17.5" y="6.5" width="13" height="3.4" rx="1.7" fill="#fff" />
      <circle cx="20" cy="34" r="2.2" fill="#fff" />
      <circle cx="27.5" cy="31.5" r="1.6" fill="#fff" />
      <circle cx="28" cy="36.5" r="1.3" fill="#fff" />
      <circle cx="35.5" cy="12.5" r="2.4" fill="#67e8f9" />
      <circle cx="12.5" cy="15" r="1.7" fill="#fde68a" />
    </svg>
  );
}
