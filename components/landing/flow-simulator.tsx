"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { ACTORS, FLOW_STEPS } from "@/lib/flow/steps";
import { createPkcePair, type PkcePair } from "@/lib/jwt/pkce";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 2600;

/**
 * A sequence diagram of the Authorization Code flow with PKCE, driven by real
 * cryptographic values.
 *
 * The verifier and challenge shown are generated in the browser by Web Crypto
 * on mount — a viewer can copy the verifier, run it through SHA-256 themselves,
 * and get back the challenge on screen. Nothing here is a decorative fake.
 */
export function FlowSimulator() {
  const [pkce, setPkce] = useState<PkcePair | null>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Someone who has asked the OS for reduced motion should get the content,
  // not a cross-fade. The panel still swaps — it just does so instantly.
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    void createPkcePair().then(setPkce);
  }, []);

  const regenerate = useCallback(() => {
    setPlaying(false);
    setActive(0);
    void createPkcePair().then(setPkce);
  }, []);

  useEffect(() => {
    if (!playing) return;

    timer.current = setTimeout(() => {
      setActive((current) => {
        if (current >= FLOW_STEPS.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, AUTOPLAY_MS);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [playing, active]);

  const step = FLOW_STEPS[active];
  if (!step) return null;

  const atEnd = active === FLOW_STEPS.length - 1;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* ---------- Sequence diagram ---------- */}
      <Card className="overflow-hidden">
        <div className="border-border bg-surface-2 flex items-center justify-between border-b px-4 py-3">
          <span className="text-text text-sm font-medium">
            Authorization Code + PKCE
          </span>
          <Badge tone="neutral">
            Step {active + 1} of {FLOW_STEPS.length}
          </Badge>
        </div>

        <div className="px-4 pt-4">
          <div className="grid grid-cols-3 gap-2">
            {ACTORS.map((actor, index) => {
              const involved = step.from === index || step.to === index;
              return (
                <div
                  key={actor}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-center text-xs font-medium transition-colors duration-300",
                    involved
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface-2 text-subtle",
                  )}
                >
                  {actor}
                </div>
              );
            })}
          </div>
        </div>

        <ol className="relative px-4 pt-3 pb-5">
          {/* Lifelines behind the arrows. */}
          <div
            className="pointer-events-none absolute inset-x-4 top-0 bottom-5 grid grid-cols-3"
            aria-hidden="true"
          >
            {ACTORS.map((actor) => (
              <div key={actor} className="flex justify-center">
                <span className="bg-border w-px" />
              </div>
            ))}
          </div>

          {FLOW_STEPS.map((flowStep, index) => (
            <li key={flowStep.id} className="relative">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setActive(index);
                }}
                aria-current={index === active ? "step" : undefined}
                className="group block w-full rounded-md py-1.5"
              >
                <span className="sr-only">
                  Step {index + 1}: {flowStep.title}
                </span>
                <Arrow
                  from={flowStep.from}
                  to={flowStep.to}
                  label={flowStep.label}
                  isActive={index === active}
                  isPast={index < active}
                />
              </button>
            </li>
          ))}
        </ol>

        <div className="border-border flex flex-wrap items-center gap-2 border-t px-4 py-3">
          <Button
            size="sm"
            onClick={() => {
              if (atEnd) {
                setActive(0);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
          >
            {atEnd ? "Replay" : playing ? "Pause" : "Play"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPlaying(false);
              setActive((i) => Math.max(0, i - 1));
            }}
            disabled={active === 0}
          >
            Back
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPlaying(false);
              setActive((i) => Math.min(FLOW_STEPS.length - 1, i + 1));
            }}
            disabled={atEnd}
          >
            Next
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={regenerate}
            className="ml-auto"
          >
            New PKCE pair
          </Button>
        </div>
      </Card>

      {/* ---------- Step detail ---------- */}
      <Card className="flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="flex h-full flex-col"
          >
            <div className="border-border border-b px-5 py-4">
              <h3 className="text-text text-base font-semibold">
                {step.title}
              </h3>
              <p className="text-muted mt-1.5 text-sm leading-relaxed">
                {step.detail}
              </p>
            </div>

            <pre className="text-muted flex-1 overflow-x-auto px-5 py-4 font-mono text-xs leading-relaxed">
              <code>{pkce ? step.wire(pkce) : "Generating PKCE pair..."}</code>
            </pre>

            {step.security ? (
              <div className="border-border bg-surface-2 border-t px-5 py-3">
                <p className="text-muted flex gap-2 text-xs leading-relaxed">
                  <ShieldIcon />
                  <span>{step.security}</span>
                </p>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
  );
}

/**
 * Draws the arrow for one hop. The line spans the columns between the two
 * actors, with the arrowhead on the destination side.
 *
 * De-emphasis is done with colour tokens rather than opacity. Fading text to
 * 30% produced a 1.58:1 contrast ratio — visually "subtle", but genuinely
 * unreadable for anyone with low vision, and a real WCAG failure.
 */
function Arrow({
  from,
  to,
  label,
  isActive,
  isPast,
}: {
  from: number;
  to: number;
  label: string;
  isActive: boolean;
  isPast: boolean;
}) {
  const start = Math.min(from, to);
  const span = Math.abs(to - from);
  const pointsRight = to > from;

  return (
    <div className="grid grid-cols-3 items-center">
      <div
        className="relative flex items-center"
        style={{
          gridColumnStart: start + 1,
          gridColumnEnd: `span ${span + 1}`,
        }}
      >
        <div
          className={cn(
            "relative mx-auto flex w-[calc(100%-2rem)] items-center transition-colors duration-300",
            pointsRight ? "flex-row" : "flex-row-reverse",
          )}
        >
          <span
            className={cn(
              "h-px flex-1 transition-colors duration-300",
              isActive
                ? "bg-accent"
                : isPast
                  ? "bg-border-strong"
                  : "bg-border",
            )}
          />
          <span
            className={cn(
              "h-0 w-0 border-y-[4px] border-y-transparent transition-colors duration-300",
              pointsRight
                ? "border-l-[6px]"
                : "border-r-[6px]",
              isActive
                ? pointsRight
                  ? "border-l-accent"
                  : "border-r-accent"
                : pointsRight
                  ? "border-l-border-strong"
                  : "border-r-border-strong",
            )}
          />
          <span
            className={cn(
              "bg-surface absolute left-1/2 -translate-x-1/2 -translate-y-[9px] px-1.5 font-mono text-[0.6875rem] whitespace-nowrap transition-colors duration-300",
              isActive
                ? "text-accent"
                : isPast
                  ? "text-muted"
                  : "text-subtle",
            )}
          >
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-accent mt-0.5 shrink-0"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}
