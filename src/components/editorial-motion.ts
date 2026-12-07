type MotionControls = {
  cancel: () => void;
  finished: Promise<unknown>;
};

export type ReferenceMotion = {
  animate: (
    elements: Element | Element[],
    keyframes: Record<string, (number | string)[]>,
    options: {
      duration: number;
      easing: [number, number, number, number];
      delay?: (index: number, total: number) => number;
    },
  ) => MotionControls;
  inView: (
    elements: Element[],
    onEnter: (entry: IntersectionObserverEntry) => void,
    options: { amount: number },
  ) => () => void;
  stagger: (interval: number, options: { from: "center" }) => (index: number, total: number) => number;
};

const easeOut: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function observeEditorialMotion(motion: ReferenceMotion | undefined, preference: MediaQueryList) {
  const targets = Array.from(document.querySelectorAll("#content [data-np-motion]"));
  if (!motion || !targets.length || !("IntersectionObserver" in window)) return;

  const playing = new Set<MotionControls>();
  const track = (controls: MotionControls) => {
    playing.add(controls);
    const remove = () => playing.delete(controls);
    void controls.finished.then(remove, remove);
  };

  preference.addEventListener("change", () => {
    if (preference.matches) playing.forEach((controls) => controls.cancel());
  });

  motion.inView(targets, ({ target }) => {
    if (preference.matches) return;

    if (target instanceof HTMLImageElement) {
      void target.decode().then(() => {
        if (preference.matches || !target.isConnected) return;
        track(motion.animate(target, { opacity: [0.82, 1], transform: ["scale(1.04)", "scale(1)"] }, {
          duration: 0.7,
          easing: easeOut,
        }));
      }, () => undefined);
    } else if (target.matches('[data-np-motion="waveform"]')) {
      track(motion.animate(Array.from(target.children), { transform: ["scaleY(0.55)", "scaleY(1.12)", "scaleY(1)"] }, {
        duration: 0.58,
        delay: motion.stagger(0.026, { from: "center" }),
        easing: easeOut,
      }));
    }
  }, { amount: 0.32 });
}
