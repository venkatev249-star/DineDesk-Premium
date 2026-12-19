export function Logo({
  inverted = false,
  className = "",
}: {
  inverted?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="1"
          stroke={inverted ? "#B89B62" : "#B89B62"}
          strokeWidth="1.2"
        />
        <path
          d="M11 9.5H17.5C22.4 9.5 25.5 12.9 25.5 18C25.5 23.1 22.4 26.5 17.5 26.5H11V9.5Z"
          stroke={inverted ? "#F8F6F0" : "#173D32"}
          strokeWidth="1.4"
        />
        <path
          d="M14.5 12.5H17.3C20.3 12.5 22.2 14.7 22.2 18C22.2 21.3 20.3 23.5 17.3 23.5H14.5V12.5Z"
          stroke="#B89B62"
          strokeWidth="1"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[22px] font-semibold tracking-[0.04em] ${
            inverted ? "text-[#F8F6F0]" : "text-[#173D32]"
          }`}
        >
          DineDesk
        </span>
        <span
          className={`mt-0.5 text-[9px] font-medium uppercase tracking-[0.26em] ${
            inverted ? "text-[#B89B62]" : "text-[#967c48]"
          }`}
        >
          Fine Dining
        </span>
      </span>
    </span>
  );
}
