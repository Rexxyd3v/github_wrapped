'use client';
import { useEffect, useRef, type RefObject } from 'react';

type AudioGraph = {
  context: AudioContext;
  analyser: AnalyserNode;
  source: MediaElementAudioSourceNode;
};
export function useMusicMotion(
  audio: RefObject<HTMLAudioElement | null>,
  scope: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const graph = useRef<AudioGraph | null>(null);
  const lastBeat = useRef(0);
  async function connect() {
    if (!audio.current || !window.AudioContext) return;
    if (!graph.current) {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      const source = context.createMediaElementSource(audio.current);
      source.connect(analyser);
      analyser.connect(context.destination);
      graph.current = { context, analyser, source };
    }
    if (graph.current.context.state === 'suspended') await graph.current.context.resume();
  }
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      average = 0,
      last = 0;
    const data = new Uint8Array(128);
    const bars = scope.current?.querySelectorAll<HTMLElement>('.story-audio-meter i');
    function tick(now: number) {
      if (
        enabled &&
        !preference.matches &&
        !document.hidden &&
        audio.current &&
        !audio.current.paused &&
        graph.current
      ) {
        graph.current.analyser.getByteFrequencyData(data);
        const energy = data.slice(1, 10).reduce((sum, n) => sum + n, 0) / 9 / 255;
        average = average * 0.94 + energy * 0.06;
        if (energy > 0.22 && energy > average * 1.12 && now - last > 320) {
          last = now;
          lastBeat.current = now;
          scope.current
            ?.querySelectorAll<HTMLElement>('.story-title-ink, .story-visual .page-sticker')
            .forEach((element) => {
              element.animate([{ scale: '1' }, { scale: '1.025' }, { scale: '1' }], {
                duration: 260,
                easing: 'ease-out',
              });
            });
        }
        bars?.forEach(
          (bar, index) =>
            (bar.style.transform = `scaleY(${0.12 + (data[index * 8 + 1] / 255) * 0.88})`),
        );
      }
      frame = requestAnimationFrame(tick);
    }
    if (enabled && !preference.matches) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      bars?.forEach((bar) => bar.style.removeProperty('transform'));
    };
  }, [audio, scope, enabled]);
  useEffect(
    () => () => {
      const current = graph.current;
      if (current) {
        current.source.disconnect();
        current.analyser.disconnect();
        void current.context.close();
        graph.current = null;
      }
    },
    [],
  );
  return { connect, lastBeat };
}
