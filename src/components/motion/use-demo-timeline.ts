"use client";

import * as React from "react";

export interface DemoTimelineStep {
  id: string;
  start: number;
  duration: number;
}

interface UseDemoTimelineOptions<T extends DemoTimelineStep> {
  steps: readonly T[];
  autoPlay?: boolean;
  reducedMotionFallbackStepId?: string;
}

export function useDemoTimeline<T extends DemoTimelineStep>({
  steps,
  autoPlay = true,
  reducedMotionFallbackStepId,
}: UseDemoTimelineOptions<T>) {
  const total = steps.length
    ? steps[steps.length - 1].start + steps[steps.length - 1].duration
    : 0;
  const lastIndex = Math.max(0, steps.length - 1);
  const fallbackIndex = React.useMemo(() => {
    if (!reducedMotionFallbackStepId) return lastIndex;
    const found = steps.findIndex((step) => step.id === reducedMotionFallbackStepId);
    return found >= 0 ? found : lastIndex;
  }, [lastIndex, reducedMotionFallbackStepId, steps]);

  const [stepIndex, setStepIndex] = React.useState(0);
  const [playing, setPlaying] = React.useState(autoPlay);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [inView, setInView] = React.useState(true);
  const [pageVisible, setPageVisible] = React.useState(true);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const progressRef = React.useRef<HTMLDivElement | null>(null);
  const elapsedRef = React.useRef(0);
  const stepIndexRef = React.useRef(0);
  const lastTimestampRef = React.useRef<number | null>(null);

  const commitStep = React.useCallback((index: number) => {
    stepIndexRef.current = index;
    setStepIndex(index);
  }, []);

  const paintProgress = React.useCallback(() => {
    if (!progressRef.current) return;
    const progress = total > 0 ? Math.min(1, Math.max(0, elapsedRef.current / total)) : 0;
    progressRef.current.style.transform = `scaleX(${progress})`;
  }, [total]);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    function applyPreference() {
      setReducedMotion(media.matches);
      if (!media.matches) return;

      setPlaying(false);
      const fallback = steps[fallbackIndex];
      if (!fallback) return;
      elapsedRef.current = fallback.start;
      commitStep(fallbackIndex);
      paintProgress();
    }

    applyPreference();
    media.addEventListener("change", applyPreference);
    return () => media.removeEventListener("change", applyPreference);
  }, [commitStep, fallbackIndex, paintProgress, steps]);

  React.useEffect(() => {
    const element = rootRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    function handleVisibility() {
      setPageVisible(document.visibilityState === "visible");
    }

    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  React.useEffect(() => {
    if (!playing || !inView || !pageVisible || total <= 0) {
      lastTimestampRef.current = null;
      return;
    }

    let frame = 0;

    function tick(timestamp: number) {
      if (lastTimestampRef.current === null) lastTimestampRef.current = timestamp;
      const delta = timestamp - lastTimestampRef.current;
      lastTimestampRef.current = timestamp;
      elapsedRef.current = (elapsedRef.current + delta) % total;

      const nextIndex = steps.findIndex(
        (step) =>
          elapsedRef.current >= step.start &&
          elapsedRef.current < step.start + step.duration
      );

      if (nextIndex >= 0 && nextIndex !== stepIndexRef.current) {
        commitStep(nextIndex);
      }

      paintProgress();
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      lastTimestampRef.current = null;
    };
  }, [commitStep, inView, pageVisible, paintProgress, playing, steps, total]);

  const toggle = React.useCallback(() => {
    setPlaying((previous) => !previous);
  }, []);

  const pause = React.useCallback(() => {
    setPlaying(false);
  }, []);

  const replay = React.useCallback(() => {
    elapsedRef.current = 0;
    commitStep(0);
    paintProgress();
    setPlaying(true);
  }, [commitStep, paintProgress]);

  const goToStep = React.useCallback(
    (index: number) => {
      const clamped = Math.min(lastIndex, Math.max(0, index));
      const step = steps[clamped];
      elapsedRef.current = step ? step.start : 0;
      commitStep(clamped);
      paintProgress();
      setPlaying(false);
    },
    [commitStep, lastIndex, paintProgress, steps]
  );

  return {
    stepIndex,
    step: steps[stepIndex] ?? steps[0],
    total,
    playing,
    reducedMotion,
    rootRef,
    progressRef,
    toggle,
    pause,
    replay,
    goToStep,
  };
}
