import { useEffect, useRef, useState } from "react";

/**
 * The commit control every manipulative shares: a big, obvious "I'm done" button
 * (a check icon AND words, never colour alone), golden with ink text in the
 * jungle palette. Keeps each renderer's test id and gives tactile `data-wiggle` feedback on press.
 */
export default function DoneButton({
  testId,
  onClick,
  disabled = false,
}: {
  testId: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const [wiggling, setWiggling] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  const handlePress = () => {
    if (disabled) return;
    setWiggling(true);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setWiggling(false), 240);
  };

  return (
    <div className="flex justify-center pt-2 sm:pt-3 short:pt-1">
      <button
        type="button"
        data-testid={testId}
        data-wiggle={wiggling ? "true" : undefined}
        onPointerDown={handlePress}
        onClick={() => {
          handlePress();
          onClick();
        }}
        disabled={disabled}
        className="flex min-h-16 min-w-48 cursor-pointer items-center justify-center gap-3 rounded-[22px] border-[3px] border-jg-ink bg-jg-golden px-8 text-2xl font-black text-jg-ink shadow-[0_6px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)] disabled:cursor-default disabled:opacity-60 data-[wiggle=true]:scale-95"
      >
        <span aria-hidden="true">✓</span>
        Done
      </button>
    </div>
  );
}
