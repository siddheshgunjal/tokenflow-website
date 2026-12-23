import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";

import logoMark from "../assets/logo-mark.png";
import { Icon, type IconName } from "../demo/components/Icons";
import {
  formatCompact,
  formatMoney,
  formatNumber,
  formatPercent,
} from "../demo/lib/format";
import { mockCoreSnapshot } from "../demo/lib/mock";
import { DemoEmbed } from "./DemoEmbed";
import { DownloadDialog } from "./DownloadDialog";
import { latestReleaseVersion } from "./releaseVersion";
import { detectOS, type DownloadPlatform } from "./platform";

const GITHUB_URL = "https://github.com/siddheshgunjal/TokenFlow";
const README_URL = "https://github.com/siddheshgunjal/TokenFlow#readme";
const CONTRIBUTING_URL =
  "https://github.com/siddheshgunjal/TokenFlow/blob/main/CONTRIBUTING.md";
const PORTFOLIO_URL = "https://siddheshgunjal.github.io/";

const FEATURES: Array<{
  icon: IconName;
  title: string;
  description: string;
}> = [
  {
    icon: "monitor",
    title: "Every source, one dashboard",
    description:
      "Ollama, Radiance, llama.cpp, vLLM, Strata, Magnitude, and Moltra, plus Claude Code, Codex, GitHub Copilot, Antigravity, Gemini CLI, OpenCode, OpenRouter, and Mistral Vibe — all together in one private view.",
  },
  {
    icon: "activity",
    title: "Token & cache accounting",
    description:
      "New input, output, context, cached, and reasoning tokens captured per request or turn, with cache hit rates.",
  },
  {
    icon: "clock",
    title: "Limits & pacing",
    description:
      "Claude, Codex, Copilot, Antigravity, Gemini & Mistral Vibe quota windows, plus DeepSeek, OpenCode, OpenRouter & Mistral balances, with pacing forecasts before you hit the wall.",
  },
  {
    icon: "zap",
    title: "Model performance",
    description:
      "Compare model usage and speed. Merge or delete recorded labels without changing installed models.",
  },
  {
    icon: "grid",
    title: "Calendar drill-down",
    description:
      "Explore monthly usage heatmaps and 24-hour charts for any selected day.",
  },
  {
    icon: "download",
    title: "Unified history export",
    description:
      "Export request history and per-project, per-session, or per-model detail tables to CSV.",
  },
];

type ProviderCard = {
  icon: IconName;
  name: string;
  method: string;
  description: string;
};

/**
 * Showcase groups for the Providers section. Local engines are captured
 * through the loopback proxy; frontier providers are read from local
 * transcripts or opt-in API sync. New integrations go in the matching
 * group's items; every group renders as a single row that scrolls
 * horizontally at lg (drag, snap, and edge buttons included), so cards
 * keep their 4-across width no matter how many items a group holds.
 */
const PROVIDER_GROUPS: Array<{
  id: string;
  label: string;
  blurb: string;
  items: ProviderCard[];
}> = [
  {
    id: "local-engines",
    label: "Local engines",
    blurb:
      "Loopback proxy · per-request tokens, cache rates, and tok/s. Nothing leaves your machine.",
    items: [
      {
        icon: "ollama",
        name: "Ollama",
        method: "Loopback proxy",
        description:
          "Ollama server with per-request tokens, cache rates, and native or estimated tok/s.",
      },
      {
        icon: "radiance",
        name: "Radiance",
        method: "Loopback proxy",
        description:
          "OpenAI-, Anthropic-, and llama-server-compatible proxy with per-request tokens, cache rates, and speed tracking.",
      },
      {
        icon: "llamacpp",
        name: "llama.cpp",
        method: "Loopback proxy",
        description:
          "llama-server with per-request tokens, cache rates, and speed tracking for local GGUF models.",
      },
      {
        icon: "vllm",
        name: "vLLM",
        method: "Loopback proxy",
        description:
          "OpenAI-compatible vLLM server with per-request tokens, cache rates, and speed tracking.",
      },
      {
        icon: "strata",
        name: "Strata",
        method: "Loopback proxy",
        description:
          "Strata server with OpenAI-, Anthropic-, and Responses-compatible APIs, per-request tokens, cache rates, and speed tracking.",
      },
      {
        icon: "magnitude",
        name: "Magnitude",
        method: "Loopback proxy",
        description:
          "Magnitude server with OpenAI-, Anthropic-, and Responses-compatible APIs, per-request tokens, cache rates, and speed tracking.",
      },
      {
        icon: "moltra",
        name: "Moltra",
        method: "Loopback proxy",
        description:
          "Pure-C LLM inference engine with per-request tokens, cache rates, and speed tracking.",
      },
    ],
  },
  {
    id: "frontier-providers",
    label: "Frontier providers",
    blurb:
      "Read from local transcripts, or opt-in sync over HTTPS. Keys stay in your keychain.",
    items: [
      {
        icon: "claude",
        name: "Claude Code",
        method: "Local logs",
        description:
          "Projects, sessions, models, token totals, and opt-in subscription limits from JSONL transcripts.",
      },
      {
        icon: "codex",
        name: "OpenAI Codex",
        method: "Local logs",
        description:
          "Turns, reasoning tokens, plan limits, and reset credits from local rollout files.",
      },
      {
        icon: "copilot",
        name: "GitHub Copilot",
        method: "Local logs",
        description:
          "Tokens, quota windows, and credit balances from VS Code-family sessions, CLI/Desktop state.",
      },
      {
        icon: "antigravity",
        name: "Antigravity",
        method: "Local logs",
        description:
          "Turns, sessions, and models from local conversation stores, with opt-in quota windows from the app's RPC, the `agy` CLI, or Google sign-in.",
      },
      {
        icon: "gemini",
        name: "Gemini CLI",
        method: "Local logs",
        description:
          "Sessions, models, and token totals from ~/.gemini session files, with opt-in quota polling via Google sign-in.",
      },
      {
        icon: "mistral",
        name: "Mistral Vibe",
        method: "Local logs",
        description:
          "Sessions, tokens, cache, and API value from ~/.vibe session logs, with opt-in Vibe quotas, included budgets, and wallet credits via Mistral keys.",
      },
      {
        icon: "deepseek",
        name: "DeepSeek",
        method: "Balance sync",
        description:
          "Account balance and day, week, or month trends, polled over HTTPS with a key stored in your OS keychain.",
      },
      {
        icon: "openrouter",
        name: "OpenRouter",
        method: "Balance sync",
        description:
          "Pay-as-you-go credits, key limits, and spend, polled over HTTPS with a key stored in your OS keychain.",
      },
      {
        icon: "opencode",
        name: "OpenCode",
        method: "Local logs",
        description:
          "Sessions and token totals from the local OpenCode store, with opt-in Go quota and Zen credit balances.",
      },
    ],
  },
];

export function Landing() {
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadPlatform, setDownloadPlatform] =
    useState<DownloadPlatform>("Linux");
  const openDownload = useCallback((platform: DownloadPlatform) => {
    setDownloadPlatform(platform);
    setDownloadOpen(true);
  }, []);
  const closeDownload = useCallback(() => setDownloadOpen(false), []);

  return (
    <div id="top" className="app-surface min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-canvas"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <DemoSection onDownload={openDownload} />
        <MemorySection />
        <FeatureSection />
        <ProvidersSection />
        <GettingStarted />
        <HowItWorks />
        <DownloadSection onDownload={openDownload} />
      </main>
      <SiteFooter />
      <DownloadDialog
        open={downloadOpen}
        platform={downloadPlatform}
        onClose={closeDownload}
      />
    </div>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = "mobile-site-navigation";
  const menuRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target)) return;
      if (menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    const desktopMedia = window.matchMedia("(min-width: 768px)");
    const onDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    desktopMedia.addEventListener("change", onDesktop);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
      desktopMedia.removeEventListener("change", onDesktop);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-canvas/75 backdrop-blur-xl">
      <div className="relative mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-5 sm:gap-4 lg:px-8">
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 justify-self-start"
        >
          <img
            src={logoMark}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span className="shrink-0 text-lg font-bold tracking-tight text-white">
            TokenFlow
          </span>
        </a>

        <nav className="hidden items-center gap-3 justify-self-center text-[13px] text-muted md:flex lg:gap-6 lg:text-sm">
          <a href="#memory" className="transition-colors hover:text-ink">
            Memory
          </a>
          <a href="#features" className="transition-colors hover:text-ink">
            Features
          </a>
          <a href="#providers" className="transition-colors hover:text-ink">
            Providers
          </a>
          <a
            href="#getting-started"
            className="transition-colors hover:text-ink"
          >
            Getting Started
          </a>
          <a href="#how-it-works" className="transition-colors hover:text-ink">
            How it works
          </a>
          <a href="#download" className="transition-colors hover:text-ink">
            Download
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            GitHub
            <Icon name="external" className="h-3 w-3" />
          </a>
        </nav>

        <div className="col-start-3 flex shrink-0 items-center gap-2 justify-self-end">
          <a
            href="#demo"
            className="btn-secondary hidden px-3 py-1.5 text-[13px] lg:inline-flex"
          >
            Try demo
          </a>
          <a href="#download" className="btn-primary px-3 py-1.5 text-[13px]">
            Download
          </a>
          <button
            type="button"
            ref={menuButtonRef}
            aria-controls={menuId}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.035] text-muted transition-colors hover:text-white md:hidden"
          >
            {menuOpen ? (
              <Icon name="x" className="h-4 w-4" />
            ) : (
              <span
                className="flex h-4 w-4 flex-col justify-center gap-[4px]"
                aria-hidden="true"
              >
                <span className="h-px w-full bg-current" />
                <span className="h-px w-full bg-current" />
                <span className="h-px w-full bg-current" />
              </span>
            )}
          </button>
        </div>

        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className={`mobile-navigation-backdrop fixed inset-x-0 bottom-0 top-16 z-[45] bg-canvas/20 md:hidden ${
            menuOpen ? "is-open" : ""
          }`}
        />
        <nav
          ref={menuRef}
          id={menuId}
          aria-label="Mobile navigation"
          aria-hidden={!menuOpen}
          className={`mobile-navigation-dropdown absolute left-5 right-5 top-[calc(100%+0.5rem)] z-[50] origin-top-right grid rounded-2xl border border-white/[0.16] bg-[#0D1420]/95 p-2 shadow-[0_24px_70px_-18px_rgba(0,0,0,0.82)] md:hidden ${
            menuOpen ? "is-open" : ""
          }`}
        >
          {[
            ["Memory", "#memory"],
            ["Features", "#features"],
            ["Providers", "#providers"],
            ["Getting Started", "#getting-started"],
            ["How it works", "#how-it-works"],
            ["Interactive demo", "#demo"],
            ["Download", "#download"],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-ink/80 transition-colors hover:bg-white/[0.08] hover:text-ink"
            >
              {label}
            </a>
          ))}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex items-center justify-between rounded-lg border-t border-white/[0.08] px-3 py-2.5 text-sm text-ink/80 transition-colors hover:bg-white/[0.08] hover:text-ink"
          >
            GitHub
            <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </nav>
      </div>
    </header>
  );
}

function GettingStarted() {
  const steps = [
    {
      title: "Launch TokenFlow",
      description:
        "Launch the desktop app. It runs one loopback proxy per enabled local engine, each on its own port. Ollama's default proxy listens on",
      code: "127.0.0.1:11435",
    },
    {
      title: "Connect local clients",
      description:
        "Point your clients at that engine's loopback URL. Requests pass through unchanged.",
      code: "http://127.0.0.1:11435",
    },
    {
      title: "Enable your coding agents",
      description:
        "Turn on coding-agent tracking in Settings. TokenFlow indexes Claude Code, Codex, Copilot, Antigravity, Gemini CLI, OpenCode, and Mistral Vibe transcripts and sessions automatically.",
    },
    {
      title: "Opt in to limits & balances",
      description:
        "Add DeepSeek, OpenRouter, or Mistral keys for balances and Vibe quota, sign in with Google for Antigravity and Gemini quota, or enable exact Claude and Codex limits and Copilot credits.",
    },
  ];

  return (
    <section id="getting-started" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Getting Started
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Setup in minutes.
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            Each enabled local engine gets its own loopback proxy. Coding agents
            are detected from their local files, and provider sync is always
            opt-in.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="card flex flex-col items-center p-5 text-center"
            >
              <span className="font-mono text-lg font-semibold text-accent/80">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-base font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">
                {step.description}
              </p>
              {step.code ? (
                <code className="mt-4 block w-full overflow-x-auto rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-center font-mono text-[14px] text-accent">
                  {step.code}
                </code>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Hero() {
  const os = detectOS();

  return (
    <section className="site-hero relative overflow-hidden">
      <div className="site-hero-halo" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 pb-12 pt-12 text-center lg:pb-16 lg:pt-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Open source · Private by design
        </div>

        <h1 className="mt-5 max-w-4xl text-6xl font-semibold leading-[1.05] tracking-tight text-white sm:text-7xl lg:text-8xl">
          Know exactly where your <span className="hero-accent">tokens</span>{" "}
          go.
        </h1>

        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted sm:text-xl">
          A local-first dashboard for your local AI and frontier AI usage. Track
          tokens, cache, limits, balances, and history - all in one place.
        </p>

        <div className="mt-7 flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
          <a href="#download" className="btn-primary px-5 py-2.5 text-base">
            Download for {os}
          </a>
          <a href="#demo" className="btn-secondary px-5 py-2.5 text-base">
            Try the live dashboard
            <Icon name="arrow-up-right" className="h-4 w-4" />
          </a>
        </div>

        <WorksWith />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="shield" className="h-5 w-5 text-success" />
            No telemetry
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="database" className="h-5 w-5 text-cyan-500" />
            Local processing
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="key" className="h-5 w-5 text-warning" />
            Keychain protection
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="terminal" className="h-5 w-5 text-accent" />
            Built with Rust
          </span>
        </div>

        <div className="mt-10 w-full max-w-lg lg:hidden">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}

/**
 * Hero "Works with" strip. Group labels sit inline as quiet prefixes beside
 * their chips instead of stacked headings. Both groups loop as seamless
 * marquees (new engines and providers keep the loop seamless). Both come
 * from PROVIDER_GROUPS so the hero and the Providers section below never
 * drift apart.
 */
function WorksWith() {
  const reduceMotion = useReducedMotion();
  const localEngines =
    PROVIDER_GROUPS.find((group) => group.id === "local-engines")?.items ?? [];
  const frontierProviders =
    PROVIDER_GROUPS.find((group) => group.id === "frontier-providers")?.items ??
    [];

  return (
    <div className="mt-6 w-full max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Works with
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/70">
          Local engines
        </span>
        {reduceMotion ? (
          <div className="flex flex-wrap items-center gap-2">
            {localEngines.map((provider) => (
              <ProviderChip key={provider.name} provider={provider} />
            ))}
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <MarqueeStrip items={localEngines} />
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/70">
          Frontier
        </span>
        {reduceMotion ? (
          <div className="flex flex-wrap items-center gap-2">
            {frontierProviders.map((provider) => (
              <ProviderChip key={provider.name} provider={provider} />
            ))}
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <MarqueeStrip items={frontierProviders} reverse />
          </div>
        )}
      </div>
    </div>
  );
}

function ProviderChip({ provider }: { provider: ProviderCard }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[13px] text-muted">
      <Icon name={provider.icon} className="h-4 w-4 text-ink" />
      {provider.name}
    </span>
  );
}

/** Constant marquee scroll speed in pixels/second. The loop duration is
 *  derived from the measured track width, so every row — local engines and
 *  frontier alike — scrolls at the same pace regardless of chip count. */
const MARQUEE_PX_PER_SECOND = 30;

/**
 * Seamless marquee for the local-engine chips. The chip set is duplicated
 * until it fills the strip twice over (measured, so engines can be added
 * without touching this code); translating the track by -50% lands each
 * copy exactly where the previous one was. Paused on hover. Set `reverse`
 * to scroll right-to-left in the opposite direction at the same speed.
 */
function MarqueeStrip({
  items,
  reverse = false,
}: {
  items: ProviderCard[];
  reverse?: boolean;
}) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [copies, setCopies] = useState(2);
  const [duration, setDuration] = useState(40);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    const track = trackRef.current;
    if (!strip || !track) return;

    const update = () => {
      const setWidth =
        track.firstElementChild?.getBoundingClientRect().width ?? 0;
      if (!setWidth || !strip.clientWidth) return;
      const nextCopies = Math.max(
        2,
        2 * Math.ceil(strip.clientWidth / setWidth),
      );
      setCopies(nextCopies);
      // One loop travels half the track (= nextCopies / 2 chip sets); scale
      // the duration to that distance so the scroll speed stays constant.
      const loopDistance = (nextCopies / 2) * setWidth;
      setDuration(loopDistance / MARQUEE_PX_PER_SECOND);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [items]);

  return (
    <div ref={stripRef} className="works-marquee overflow-hidden py-1">
      <div
        ref={trackRef}
        className={`works-marquee-track flex w-max${reverse ? " works-marquee-track-reverse" : ""}`}
        style={{ animationDuration: `${duration.toFixed(2)}s` }}
      >
        {Array.from({ length: copies }).map((_, copyIndex) => (
          <div
            key={copyIndex}
            aria-hidden={copyIndex > 0}
            className="flex shrink-0 items-center gap-2 pr-2"
          >
            {items.map((provider) => (
              <ProviderChip
                key={`${copyIndex}-${provider.name}`}
                provider={provider}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function HeroPreview() {
  const snapshot = useMemo(() => mockCoreSnapshot(), []);
  const days = snapshot.daily.slice(-14);
  const maxDay = Math.max(...days.map((day) => day.totalTokens), 1);
  const recentTotal = days.reduce((sum, day) => sum + day.totalTokens, 0);
  const balance = snapshot.latestBalance;

  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2rem] bg-accent/[0.06] blur-3xl" />
      <div className="card relative overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
              <Icon name="grid" className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-ink">
                Usage overview
              </p>
              <p className="text-[11px] text-muted">Sample dashboard</p>
            </div>
          </div>
          <span className="chip text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_8px_rgba(34,197,95,0.7)]" />
            Mock preview
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <MiniStat
            label="Input today"
            value={formatCompact(snapshot.totals.todayNewInputTokens)}
            tone="accent"
          />
          <MiniStat
            label="Output today"
            value={formatCompact(snapshot.totals.todayOutputTokens)}
            tone="blue"
          />
          <MiniStat
            label="Cache hit"
            value={formatPercent(snapshot.totals.cacheHitRate)}
            tone="amber"
          />
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Last 14 days</span>
            <span className="font-mono tabular-nums">
              {formatCompact(recentTotal)} tokens
            </span>
          </div>
          <div className="mt-3 flex h-24 items-end gap-1.5">
            {days.map((day) => (
              <span
                key={day.date}
                title={`${day.date} · ${formatNumber(day.totalTokens)} tokens`}
                className={`min-w-0 flex-1 rounded-t-[3px] ${
                  day.totalTokens > 0
                    ? "bg-gradient-to-t from-accent/20 to-accent/80"
                    : "bg-white/[0.06]"
                }`}
                style={{
                  height: `${Math.max(
                    4,
                    Math.round((day.totalTokens / maxDay) * 100),
                  )}%`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <span className="inline-flex items-center gap-2 text-[13px] text-muted">
            <Icon name="wallet" className="h-4 w-4 text-accent-blue" />
            DeepSeek balance
          </span>
          <span className="font-mono text-base font-semibold tabular-nums text-white">
            {formatMoney(
              balance?.totalBalance ?? "0",
              balance?.currency ?? "USD",
            )}
          </span>
        </div>

        {snapshot.claude || snapshot.codex || snapshot.copilot ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {snapshot.claude ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <Icon name="claude" className="h-3.5 w-3.5" />
                  Claude Code
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                  {formatCompact(snapshot.claude.today.totalTokens)}
                  <span className="ml-1 font-sans text-[10px] font-normal text-muted">
                    today
                  </span>
                </p>
              </div>
            ) : null}
            {snapshot.codex ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <Icon name="codex" className="h-3.5 w-3.5" />
                  OpenAI Codex
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                  {formatCompact(snapshot.codex.today.totalTokens)}
                  <span className="ml-1 font-sans text-[10px] font-normal text-muted">
                    today
                  </span>
                </p>
              </div>
            ) : null}
            {snapshot.copilot ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <Icon name="copilot" className="h-3.5 w-3.5" />
                  GitHub Copilot
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                  {formatCompact(snapshot.copilot.today.totalTokens)}
                  <span className="ml-1 font-sans text-[10px] font-normal text-muted">
                    today
                  </span>
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="zap" className="h-3 w-3 text-warning" />
            {snapshot.streakDays}-day streak
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="terminal" className="h-3 w-3 text-accent" />
            {snapshot.models.length} models tracked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="activity" className="h-3 w-3 text-accent-blue" />
            {formatCompact(snapshot.totals.totalTokens)} in 30 days
          </span>
        </div>
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "accent" | "blue" | "amber";
}) {
  const dot = {
    accent: "bg-accent",
    blue: "bg-accent-blue",
    amber: "bg-warning",
  }[tone];

  return (
    <div className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
        <p className="truncate text-[11px] text-muted">{label}</p>
      </div>
      <p className="mt-1.5 truncate font-mono text-base font-semibold tabular-nums text-white">
        {value}
      </p>
    </div>
  );
}

function DemoSection({
  onDownload,
}: {
  onDownload: (platform: DownloadPlatform) => void;
}) {
  return (
    <section id="demo" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-[1408px] px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Interactive demo
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Explore the live dashboard
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            This is the real TokenFlow UI. Go on, Try it out!
          </p>
        </div>

        <div className="mt-8">
          <DemoEmbed onDownload={onDownload} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="shield" className="h-5 w-5 text-success" />
            No data leaves your browser
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="database" className="h-5 w-5 text-cyan-500" />
            Everything processed locally
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="terminal" className="h-5 w-5 text-accent" />
            No install or account required
          </span>
        </div>
      </div>
    </section>
  );
}

function FeatureSection() {
  return (
    <section id="features" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Features
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Every source, one private view
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            TokenFlow turns local request logs and coding-agent transcripts into
            the numbers that matter: tokens, cache efficiency, model mix,
            throughput, plan limits, balances, and export-ready history.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="card flex flex-col items-center p-5 text-center transition-colors hover:border-white/[0.14] hover:bg-white/[0.03] lg:min-h-[13.5rem] lg:justify-center"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
                <Icon name={feature.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-ink">
                {feature.title}
              </h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * One providers group as a single row that scrolls horizontally at lg. Mouse
 * drag scrolls the row (touch keeps native momentum scrolling) with snap
 * disabled mid-drag so the scroll follows the pointer 1:1 instead of stepping
 * between snap points, then re-snaps on release. Edge buttons sit outside the
 * scroll container — in the flex flow, never over the cards — and jump between
 * the start and end. The buttons' slots are always reserved so every group's
 * cards share an identical width; the buttons themselves only become visible
 * while the row overflows (a group that fits shows empty gutters instead).
 */
function ProviderRow({ group }: { group: (typeof PROVIDER_GROUPS)[number] }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({
    overflowing: false,
    start: true,
    end: true,
  });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ active: false, startX: 0, startScroll: 0 });

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({
      overflowing: max > 1,
      start: el.scrollLeft <= 1,
      end: el.scrollLeft >= max - 1,
    });
  }, []);

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges, group.items]);

  const settleRaf = useRef<number | null>(null);
  const [settling, setSettling] = useState(false);

  const cancelSettle = useCallback(() => {
    if (settleRaf.current !== null) {
      cancelAnimationFrame(settleRaf.current);
      settleRaf.current = null;
    }
    setSettling(false);
  }, []);

  useEffect(() => cancelSettle, [cancelSettle]);

  // Nearest reachable snap point (card edge) for a desired offset, so the
  // settle and the end button land on true snap positions.
  const snapTarget = (el: HTMLDivElement, desired: number) => {
    const max = el.scrollWidth - el.clientWidth;
    const card = el.firstElementChild as HTMLElement | null;
    const pitch = (card?.getBoundingClientRect().width ?? 0) + 16;
    if (pitch <= 0 || max <= 0) return Math.min(Math.max(desired, 0), max);
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < el.children.length; i += 1) {
      const candidate = i * pitch;
      if (candidate > max + 1) break;
      const dist = Math.abs(candidate - desired);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    return Math.min(best, max);
  };

  // Eased scroll for the drag settle and edge buttons — slower and gentler
  // than the browser's native smooth scroll.
  const animateScrollTo = (target: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    cancelSettle();
    const start = el.scrollLeft;
    const delta = target - start;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce || Math.abs(delta) < 1) {
      el.scrollLeft = target;
      return;
    }
    setSettling(true);
    const t0 = performance.now();
    const duration = 650;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const stepFrame = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      el.scrollLeft = start + delta * ease(p);
      if (p < 1) {
        settleRaf.current = requestAnimationFrame(stepFrame);
      } else {
        settleRaf.current = null;
        setSettling(false);
      }
    };
    settleRaf.current = requestAnimationFrame(stepFrame);
  };

  // Drag-scroll for mouse pointers only; touch devices already scroll the
  // row natively with momentum, so other pointer types are left to the
  // browser. preventDefault stops text selection while dragging.
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    cancelSettle();
    drag.current = {
      active: true,
      startX: event.clientX,
      startScroll: el.scrollLeft,
    };
    setDragging(true);
    el.setPointerCapture(event.pointerId);
    // preventDefault stops text selection mid-drag and suppresses the
    // browser's click-focus, so a mouse drag never paints the focus ring;
    // the region stays reachable via Tab for keyboard scrolling.
    event.preventDefault();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollLeft =
      drag.current.startScroll - (event.clientX - drag.current.startX);
  };
  const endDrag = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragging(false);
    const el = scrollerRef.current;
    if (!el) return;
    animateScrollTo(snapTarget(el, el.scrollLeft));
  };

  const edgeButton =
    "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-canvas/90 text-muted backdrop-blur transition-colors hover:text-white disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="mt-5 -mx-3 flex items-center gap-2 lg:mx-0 lg:gap-3">
      <button
        type="button"
        aria-label={`Scroll ${group.label.toLowerCase()} to start`}
        disabled={edges.start}
        onClick={() => animateScrollTo(0)}
        className={`${edgeButton} ${edges.overflowing ? "" : "invisible"}`}
      >
        <Icon name="chevron-right" className="h-4 w-4 rotate-180" />
      </button>
      <div
        ref={scrollerRef}
        role="region"
        aria-label={`${group.label} cards, horizontally scrollable`}
        tabIndex={0}
        onScroll={updateEdges}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={`scrollbar-hidden flex min-w-0 flex-1 flex-nowrap justify-start gap-4 overflow-x-auto pb-2 lg:pb-3 ${dragging || settling ? "" : "snap-x snap-mandatory"} ${dragging ? "cursor-grabbing select-none" : edges.overflowing ? "cursor-grab" : ""}`}
      >
        {group.items.map((provider) => (
          <div
            key={provider.name}
            className="card flex w-full shrink-0 snap-start flex-col p-5 transition-colors hover:border-white/[0.14] hover:bg-white/[0.03] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.04] text-ink ring-1 ring-white/[0.1]">
                <Icon name={provider.icon} className="h-8 w-8" />
              </span>
              <span className="rounded-full border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {provider.method}
              </span>
            </div>
            <h3 className="mt-4 text-base font-semibold text-ink">
              {provider.name}
            </h3>
            <p className="mt-2 text-[14px] leading-6 text-muted">
              {provider.description}
            </p>
          </div>
        ))}
      </div>
      <button
        type="button"
        aria-label={`Scroll ${group.label.toLowerCase()} to end`}
        disabled={edges.end}
        onClick={() => {
          const el = scrollerRef.current;
          if (el) animateScrollTo(snapTarget(el, el.scrollWidth));
        }}
        className={`${edgeButton} ${edges.overflowing ? "" : "invisible"}`}
      >
        <Icon name="chevron-right" className="h-4 w-4" />
      </button>
    </div>
  );
}

function ProvidersSection() {
  return (
    <section id="providers" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Engines & providers
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Works with the tools you already use
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            TokenFlow meets each tool where it already runs. Every calculation
            stays on-device. Nothing is uploaded.
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {PROVIDER_GROUPS.map((group) => (
            <div key={group.id}>
              <div className="mx-auto max-w-2xl text-center">
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                  {group.label}
                </h3>
                <p className="mt-2 text-[15px] leading-7 text-muted">
                  {group.blurb}
                </p>
              </div>
              <ProviderRow group={group} />
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.015] px-5 py-4 text-center sm:flex-row sm:text-left">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
            <Icon name="sparkles" className="h-5 w-5" />
          </span>
          <p className="min-w-0 flex-1 text-[14px] leading-6 text-muted">
            <span className="font-medium text-ink">
              More providers are coming.
            </span>{" "}
            Additional Local AI engines and frontier API providers are on the
            roadmap.
          </p>
          <a
            href={`${GITHUB_URL}/issues`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary shrink-0 px-3 py-1.5 text-[13px]"
          >
            Request a provider
            <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

/**
 * Counts from 0 to `target` once `active` flips true. Uses the same easing
 * language as the dot pop-ins so the row lands together.
 */
function useCountUp(target: number, active: boolean, duration = 2.8) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (reduceMotion) {
      setValue(target);
      return;
    }
    const controls = animate(0, target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [active, target, duration, reduceMotion]);

  return value;
}

function MemorySection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.25 });
  const tokenFlowMB = useCountUp(60, inView);
  const electronLowMB = useCountUp(300, inView, 3.5);
  const electronHighMB = useCountUp(800, inView, 3.5);

  return (
    <section
      ref={sectionRef}
      id="memory"
      className="scroll-mt-20 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-5xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Memory
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Unlike other tools,
            <span className="block">TokenFlow stays put</span>
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            Browser and Electron-based tools can open around 300 MB and climb
            toward 800 as you keep working. TokenFlow is built with Rust for a
            small footprint and lower memory overhead.
          </p>
          <p className="mt-2 text-[12px] leading-5 text-muted/70">
            Illustrative desktop memory comparison; actual usage varies by
            workload and platform.
          </p>
        </div>

        <div className="mt-10 space-y-8 sm:space-y-10">
          <MemoryRow
            name="TokenFlow"
            subtitle="Typical background use"
            dots={
              <div className="flex w-full flex-wrap justify-center gap-1.5 lg:justify-start">
                <Dots
                  count={6}
                  tone="accent"
                  active={inView}
                  stagger={0.24}
                  delayBase={0.35}
                />
              </div>
            }
            value={<>~{tokenFlowMB}</>}
          />
          <MemoryRow
            name="Typical Electron app"
            subtitle="Grows with use"
            dots={
              <div className="flex w-full flex-wrap justify-center gap-1.5 lg:justify-start">
                <Dots
                  count={30}
                  tone="solid"
                  active={inView}
                  stagger={0.05}
                  delayBase={0.35}
                />
                <Dots
                  count={50}
                  tone="faded"
                  active={inView}
                  stagger={0.027}
                  delayBase={1.9}
                />
              </div>
            }
            value={
              <>
                {electronLowMB}–{electronHighMB}
              </>
            }
          />
        </div>

        <p className="mt-8 text-center text-[13px] leading-6 text-muted/70">
          One dot is 10 MB. TokenFlow stays around 60 MB in the background. The
          fainter dots are the memory a typical Electron app picks up over a
          long run.
        </p>
      </div>
    </section>
  );
}

function MemoryRow({
  name,
  subtitle,
  dots,
  value,
}: {
  name: string;
  subtitle: string;
  dots: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className="grid gap-3 text-center lg:grid-cols-[12rem_1fr_auto] lg:items-center lg:gap-6 lg:text-left">
      <div>
        <p className="text-base font-semibold text-ink sm:text-lg">{name}</p>
        <p className="text-[13px] text-muted">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1" aria-hidden="true">
        {dots}
      </div>
      <p className="font-semibold tracking-tight text-white tabular-nums text-4xl sm:text-5xl lg:text-right">
        {value}
        <span className="ml-1 font-sans text-base font-medium text-muted">
          MB
        </span>
      </p>
    </div>
  );
}

function Dots({
  count,
  tone,
  active,
  stagger,
  delayBase = 0,
}: {
  count: number;
  tone: "accent" | "solid" | "faded";
  active: boolean;
  /** Seconds between each dot's pop-in. */
  stagger: number;
  /** Seconds to wait before the first dot pops in. */
  delayBase?: number;
}) {
  const reduceMotion = useReducedMotion();
  const color = {
    accent: "bg-accent",
    solid: "bg-ink/80",
    faded: "bg-white/[0.08]",
  }[tone];

  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <motion.span
          key={`${tone}-${index}`}
          className={`h-2.5 w-2.5 rounded-full ${color}`}
          initial={reduceMotion ? false : { opacity: 0, scale: 0 }}
          animate={active ? { opacity: 1, scale: 1 } : undefined}
          transition={{
            duration: reduceMotion ? 0 : 0.7,
            delay: delayBase + index * stagger,
            ease: "easeOut",
          }}
        />
      ))}
    </>
  );
}

function HowItWorks() {
  const steps = [
    {
      title: "Local requests hit the proxy",
      description:
        "Point your local clients at each engine's loopback URL. TokenFlow records token counts from the response stream without modifying it.",
      code: "http://127.0.0.1:11435",
    },
    {
      title: "Coding agents are read locally",
      description:
        "Claude Code, Codex, Copilot, Antigravity, Gemini CLI, OpenCode, and Mistral Vibe write transcripts and session state to disk. TokenFlow indexes them in place, so no prompts or responses leave your machine.",
    },
    {
      title: "One snapshot fills every card",
      description:
        "Totals, model mix, cache, throughput, subscription limits, and provider balances update as you work. No workflow changes, no extra steps, no telemetry.",
    },
  ];

  return (
    <section id="how-it-works" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            How it works
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Three steps. No workflow changes.
          </h2>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="card flex flex-col items-center p-5 text-center"
            >
              <span className="font-mono text-lg font-semibold text-accent/80">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-base font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-7 text-muted">
                {step.description}
              </p>
              {step.code ? (
                <code className="mt-4 block w-full overflow-x-auto rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-center font-mono text-[14px] text-accent">
                  {step.code}
                </code>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="shield" className="h-3.5 w-3.5 text-success" />
            Loopback only
          </span>
          <span className="text-white/10">·</span>
          <span>Transcripts stay on your machine</span>
          <span className="text-white/10">·</span>
          <span>Your tools stay untouched</span>
          <span className="text-white/10">·</span>
          <a
            href={README_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-ink hover:text-white"
          >
            Read the setup guide
            <Icon name="external" className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}

function DownloadSection({
  onDownload,
}: {
  onDownload: (platform: DownloadPlatform) => void;
}) {
  const detectedOS = detectOS();
  const platforms: Array<{
    name: DownloadPlatform;
    description: string;
  }> = [
    {
      name: "Linux",
      description: ".deb, .rpm, .AppImage, or Flatpak for x86_64 and ARM64.",
    },
    {
      name: "macOS",
      description:
        "A .dmg for Apple Silicon and Intel Macs. Not notarized yet.",
    },
    {
      name: "Windows",
      description: "An .exe installer for x64 and arm64. Not signed yet.",
    },
  ];

  return (
    <section id="download" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-base font-semibold uppercase tracking-[0.18em] text-accent">
            Download
          </p>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Download TokenFlow
          </h2>
          <p className="mt-3 text-base leading-8 text-muted sm:text-lg">
            Free and open source. Built with Rust, the desktop app uses about 60
            MB in the background.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {platforms.map((platform) => {
            const isCurrent = platform.name === detectedOS;
            return (
              <div
                key={platform.name}
                className="flex flex-col items-center rounded-2xl bg-white/[0.02] p-5 text-center transition-colors hover:bg-white/[0.04]"
              >
                <h3 className="text-lg font-semibold text-ink">
                  {platform.name}
                </h3>
                <p className="mt-2 text-[15px] leading-7 text-muted">
                  {platform.description}
                </p>
                <button
                  type="button"
                  onClick={() => onDownload(platform.name)}
                  className={`mt-5 w-full text-base ${
                    isCurrent ? "btn-primary" : "btn-secondary"
                  }`}
                >
                  Download for {platform.name}
                </button>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm leading-5 text-muted/70">
          All releases are built from source on GitHub. See the release page for
          checksums and notes. No account or payment is required.
        </p>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-5 py-6 text-[13px] text-muted sm:flex-row sm:justify-between lg:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src={logoMark}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-5 w-5 object-contain"
          />
          <span className="font-semibold text-ink">TokenFlow</span>
          <span className="text-muted/60">{latestReleaseVersion}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-ink"
          >
            GitHub
          </a>
          <a
            href={`${GITHUB_URL}/issues`}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-ink"
          >
            Issues
          </a>
          <a
            href={CONTRIBUTING_URL}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-ink"
          >
            Contributing
          </a>
        </div>

        <p className="text-center text-[12px] text-muted/60 sm:text-right">
          © {new Date().getFullYear()} Made by{" "}
          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline-offset-2 transition-colors hover:text-accent-hover hover:underline"
          >
            Siddhesh Gunjal
          </a>
        </p>
      </div>
    </footer>
  );
}
