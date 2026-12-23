import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Icon } from "../demo/components/Icons";
import { GITHUB_RELEASES_URL } from "./downloads";
import { detectOS, type DownloadPlatform } from "./platform";

export interface DemoEmbedProps {
  onDownload: (platform: DownloadPlatform) => void;
}

const createDemoApp = () =>
  lazy(() =>
    import("../demo/DemoApp").then((module) => ({
      default: module.DemoApp,
    })),
  );

class DemoErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  state: { failed: boolean } = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Keeps the failure diagnosable without telemetry or network calls.
    console.error("TokenFlow demo failed to load:", error);
  }

  render() {
    if (this.state.failed) {
      return <DemoLoadFailure onRetry={this.props.onRetry} />;
    }
    return this.props.children;
  }
}

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 800;
const MOBILE_BREAKPOINT = 1024;

export function DemoEmbed({ onDownload }: DemoEmbedProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window === "undefined" ? LOGICAL_WIDTH : window.innerWidth,
  );
  const [shouldLoad, setShouldLoad] = useState(false);
  // Bumped on retry so both the boundary (via key) and the lazy import
  // (via useMemo) are recreated, giving the retry a fresh import promise.
  const [demoKey, setDemoKey] = useState(0);

  const DemoApp = useMemo(createDemoApp, [demoKey]);
  const retryDemo = useCallback(() => setDemoKey((key) => key + 1), []);

  useLayoutEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;

    const update = () => setContainerWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isMobile = containerWidth < MOBILE_BREAKPOINT;
  const scale = Math.min(1, containerWidth / LOGICAL_WIDTH);
  const viewportHeight = LOGICAL_HEIGHT * scale;

  return (
    <div ref={wrapperRef} className="mx-auto w-full max-w-[1280px]">
      {isMobile ? (
        <DesktopOnlyNotice onDownload={onDownload} />
      ) : (
        <div className="demo-glow relative">
          <div className="demo-glow-aura" aria-hidden="true" />
          <div className="card relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
              <div className="flex items-center gap-2 text-[13px]">
                <span className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_8px_rgba(34,197,95,0.7)]" />
                <span className="font-medium text-ink">Interactive demo</span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs text-muted">
                  Sample data
                </span>
              </div>
              <span className="hidden text-[13px] text-muted sm:inline">
                Nothing leaves your browser
              </span>
            </div>

            <div
              className="relative w-full overflow-hidden bg-canvas"
              style={{ height: viewportHeight }}
            >
              {shouldLoad ? (
                <div
                  className="relative"
                  style={{
                    width: LOGICAL_WIDTH * scale,
                    height: LOGICAL_HEIGHT * scale,
                  }}
                >
                  <div
                    className="absolute left-0 top-0"
                    style={{
                      width: LOGICAL_WIDTH,
                      height: LOGICAL_HEIGHT,
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                    }}
                  >
                    <DemoErrorBoundary key={demoKey} onRetry={retryDemo}>
                      <Suspense fallback={<DemoLoading />}>
                        <DemoApp />
                      </Suspense>
                    </DemoErrorBoundary>
                  </div>
                </div>
              ) : (
                <DemoPlaceholder onLaunch={() => setShouldLoad(true)} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DesktopOnlyNotice({
  onDownload,
}: {
  onDownload: (platform: DownloadPlatform) => void;
}) {
  const os = detectOS();

  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
        <Icon name="monitor" className="h-5 w-5" />
      </span>
      <h3 className="mt-4 max-w-lg text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        Visit on desktop to see the interactive demo
      </h3>
      <p className="mt-2 max-w-md text-base leading-7 text-muted">
        The full dashboard demo needs a larger screen. Download TokenFlow or
        open this page on a laptop or desktop to try the controls.
      </p>
      {os === "Desktop" ? (
        <a href="#download" className="btn-primary mt-5 px-4 py-2 text-sm">
          <Icon name="download" className="h-4 w-4" />
          View desktop downloads
        </a>
      ) : (
        <button
          type="button"
          onClick={() => onDownload(os)}
          className="btn-primary mt-5 px-4 py-2 text-sm"
        >
          <Icon name="download" className="h-4 w-4" />
          Download for {os}
        </button>
      )}
    </div>
  );
}

function DemoPlaceholder({ onLaunch }: { onLaunch: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden bg-[#080d16] px-6 text-center">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(700px 400px at 50% 0%, rgba(0,212,192,0.12), transparent 70%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "auto, 48px 48px, 48px 48px",
        }}
      />
      <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
        <Icon name="grid" className="h-5 w-5" />
      </span>
      <div className="relative max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Live dashboard
        </p>
        <h3 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Try TokenFlow in your browser.
        </h3>
        <p className="mt-2 text-base leading-7 text-muted">
          Click through the real dashboard with sample data. No install,
          account, or network connection required.
        </p>
      </div>
      <button
        type="button"
        onClick={onLaunch}
        className="btn-primary relative px-4 py-2 text-base"
      >
        <Icon name="activity" className="h-4 w-4" />
        Launch interactive demo
      </button>
      <div className="relative grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          "Local AI proxy",
          "Claude Code",
          "OpenAI Codex",
          "GitHub Copilot",
          "Mistral Vibe",
          "Subscription limits",
          "DeepSeek balance",
          "Unified CSV export",
        ].map((label) => (
          <span
            key={label}
            className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs text-muted"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function DemoLoading() {
  return (
    <div className="app-surface flex h-full w-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-white/[0.06] px-4 text-[13px] text-muted">
        <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
        Loading demo…
      </div>
      <div className="flex-1 animate-pulse bg-white/[0.015]" />
    </div>
  );
}

function DemoLoadFailure({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#080d16] px-6 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-danger/10 text-danger ring-1 ring-danger/20">
        <Icon name="alert" className="h-5 w-5" />
      </span>
      <div className="max-w-md">
        <h3 className="text-xl font-semibold tracking-tight text-white">
          The demo couldn't load
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          Something went wrong while starting the dashboard preview. Try again,
          or install the desktop app instead.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="btn-primary px-4 py-2 text-sm"
        >
          <Icon name="refresh" className="h-4 w-4" />
          Try again
        </button>
        <a
          href={GITHUB_RELEASES_URL}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary px-4 py-2 text-sm"
        >
          Get the desktop app
          <Icon name="external" className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
