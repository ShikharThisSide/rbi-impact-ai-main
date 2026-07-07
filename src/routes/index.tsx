import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BadgeIndianRupee,
  Banknote,
  BarChart3,
  Bot,
  BrainCircuit,
  Building2,
  Car,
  ChartCandlestick,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Download,
  Factory,
  Landmark,
  LineChart,
  Loader2,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Waves,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart as ReLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchLatestPolicy,
  runAnalysis,
  type AnalysisResult,
  type PolicyData,
  type SectorImpact,
} from "@/lib/rbi-api";
import { generatePdfReport } from "@/lib/pdf-report";
import CircularProgress from "@/components/CircularProgress";
import ConfidenceBarChart from "@/components/ConfidenceBarChart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RBI Impact AI - Monetary Policy Intelligence" },
      {
        name: "description",
        content:
          "Institutional AI platform for simulating RBI policy decisions across Indian markets and sectors.",
      },
      { property: "og:title", content: "RBI Impact AI - Monetary Policy Intelligence" },
      {
        property: "og:description",
        content:
          "Predict RBI monetary policy impact across sectors, yields, currency, liquidity and credit growth.",
      },
      { property: "og:url", content: "https://rbi-impact-ai.lovable.app/" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://rbi-impact-ai.lovable.app/" }],
  }),
  component: Index,
});

const SECTORS = ["Banking", "NBFC", "Real Estate", "Auto", "FMCG", "IT"] as const;
const STANCE_OPTIONS = [
  "No Change",
  "Hawkish",
  "Neutral",
  "Accommodative",
  "Withdrawal of Accommodation",
] as const;

const VERDICT_HEX: Record<string, string> = {
  Positive: "#22C55E",
  Negative: "#F43F5E",
  Neutral: "#38BDF8",
};

const sectorIcons: Record<string, typeof Landmark> = {
  Banking: Landmark,
  NBFC: CircleDollarSign,
  "Real Estate": Building2,
  Auto: Car,
  FMCG: Factory,
  IT: BrainCircuit,
};

const marketItems = [
  { label: "Reverse Repo", value: "3.35%", delta: "unch", tone: "info" },
  { label: "MSF", value: "6.75%", delta: "+0 bps", tone: "neutral" },
  { label: "SDF", value: "6.25%", delta: "+0 bps", tone: "neutral" },
  { label: "Inflation", value: "4.8%", delta: "-20 bps", tone: "positive" },
  { label: "GDP", value: "7.8%", delta: "+30 bps", tone: "positive" },
  { label: "USDINR", value: "83.42", delta: "-0.12", tone: "positive" },
  { label: "10Y Bond", value: "7.06%", delta: "+4 bps", tone: "warning" },
];

const macroTicker = [
  "MPC watch: neutral-to-tight bias",
  "Bank NIM sensitivity elevated",
  "Liquidity impulse improving",
  "INR carry remains supportive",
  "Real estate beta high to rate cuts",
  "Credit growth baseline: 14.2%",
];

const chartData = [
  { month: "Jan", repo: 6.5, yield: 7.22, inr: 83.1 },
  { month: "Feb", repo: 6.5, yield: 7.18, inr: 83.0 },
  { month: "Mar", repo: 6.5, yield: 7.12, inr: 83.4 },
  { month: "Apr", repo: 6.5, yield: 7.08, inr: 83.2 },
  { month: "May", repo: 6.5, yield: 7.05, inr: 83.5 },
  { month: "Jun", repo: 6.5, yield: 7.06, inr: 83.42 },
];

const timelineSteps = [
  "Policy Decision",
  "Market Reaction",
  "Bank Reaction",
  "Consumer Reaction",
  "Sector Impact",
  "Economic Outcome",
];

function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050608]/82 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-200">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold uppercase tracking-[0.28em] text-white">
              RBI Impact AI
            </div>
            <div className="text-[11px] text-slate-400">Monetary Policy Intelligence</div>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 sm:inline-flex">
          <span className="h-2 w-2 rounded-full bg-emerald-300 pulse-dot" />
          Live RBI intelligence
        </div>
      </div>
    </header>
  );
}

function Index() {
  const [policy, setPolicy] = useState<PolicyData | null>(null);
  const [policyLoading, setPolicyLoading] = useState(true);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [selectedSectors, setSelectedSectors] = useState<string[]>([
    "Banking",
    "NBFC",
    "Real Estate",
  ]);
  const [sectorError, setSectorError] = useState<string | null>(null);
  const [repoChange, setRepoChange] = useState(0);
  const [crrChange, setCrrChange] = useState(0);
  const [slrChange, setSlrChange] = useState(0);
  const [newStance, setNewStance] = useState<string>("No Change");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const loadPolicy = async () => {
    setPolicyLoading(true);
    setPolicyError(null);
    try {
      const data = await fetchLatestPolicy();
      setPolicy(data);
    } catch (e) {
      setPolicyError((e as Error).message);
    } finally {
      setPolicyLoading(false);
    }
  };

  useEffect(() => {
    loadPolicy();
  }, []);

  const scenario = useMemo(() => {
    const tightening = repoChange + crrChange * 0.35 + slrChange * 0.25;
    const credit = Math.max(8.4, Math.min(17.8, 14.2 - tightening / 45));
    const bond = Math.max(6.68, Math.min(7.62, 7.06 + repoChange / 180));
    const inr = Math.max(82.4, Math.min(84.7, 83.42 - repoChange / 240 + crrChange / 500));
    const confidence = Math.round(
      Math.max(62, Math.min(94, 82 - Math.abs(repoChange) / 10 + selectedSectors.length * 1.6)),
    );
    const risk =
      Math.abs(tightening) > 65 ? "Elevated" : Math.abs(tightening) > 25 ? "Moderate" : "Contained";
    return { tightening, credit, bond, inr, confidence, risk };
  }, [repoChange, crrChange, slrChange, selectedSectors.length]);

  const projectionData = useMemo(
    () =>
      chartData.map((d, i) => ({
        ...d,
        credit: Number((scenario.credit + (i - 3) * 0.14).toFixed(1)),
        projectedYield: Number((scenario.bond + (i - 4) * 0.025).toFixed(2)),
      })),
    [scenario.bond, scenario.credit],
  );

  const toggleSector = (sector: string) => {
    setSectorError(null);
    setSelectedSectors((prev) =>
      prev.includes(sector) ? prev.filter((item) => item !== sector) : [...prev, sector],
    );
  };

  const onAnalyze = async () => {
    if (selectedSectors.length === 0) {
      setSectorError("Select at least one sector to analyze.");
      return;
    }
    if (!policy) {
      setAnalysisError("RBI policy data is not loaded yet. Please refresh.");
      return;
    }
    setAnalyzing(true);
    setAnalysisError(null);
    setResult(null);
    try {
      const res = await runAnalysis({
        policy,
        repoChange,
        crrChange,
        slrChange,
        newStance,
        sectors: selectedSectors,
      });
      setResult(res);
      setTimeout(() => {
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } catch (e) {
      setAnalysisError((e as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  const onDownloadPdf = () => {
    if (!policy || !result) return;
    generatePdfReport({
      policy,
      scenario: { repoChange, crrChange, slrChange, newStance },
      result,
    });
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#050608] text-slate-100">
      <BackgroundSystem />
      <Navbar />
      <main className="relative z-10">
        <MarketRibbon policy={policy} loading={policyLoading} />
        <Hero
          policy={policy}
          loading={policyLoading}
          error={policyError}
          onRefresh={loadPolicy}
          scenario={scenario}
        />

        <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6">
          <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr]">
            <SectorSelector
              selectedSectors={selectedSectors}
              toggleSector={toggleSector}
              error={sectorError}
            />
            <Simulator
              repoChange={repoChange}
              crrChange={crrChange}
              slrChange={slrChange}
              newStance={newStance}
              setRepoChange={setRepoChange}
              setCrrChange={setCrrChange}
              setSlrChange={setSlrChange}
              setNewStance={setNewStance}
              scenario={scenario}
              analyzing={analyzing}
              onAnalyze={onAnalyze}
            />
          </div>
        </section>

        {analysisError && (
          <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-400/25 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">
              <span className="font-medium">Analysis failed. Please try again in a moment.</span>
              <button
                onClick={onAnalyze}
                className="inline-flex items-center gap-2 font-bold text-rose-50 underline"
              >
                <RefreshCw className="h-4 w-4" /> Retry
              </button>
            </div>
          </section>
        )}

        <ChartsSection projectionData={projectionData} scenario={scenario} />

        <AnimatePresence>
          {analyzing && <ThinkingPanel />}
          {result && (
            <ResultsSection
              result={result}
              scenario={scenario}
              projectionData={projectionData}
              onDownloadPdf={onDownloadPdf}
            />
          )}
        </AnimatePresence>

        {!result && !analyzing && <EmptyState onAnalyze={onAnalyze} />}
      </main>
      <Footer />
    </div>
  );
}

function BackgroundSystem() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(34,211,238,0.14),transparent_28%),radial-gradient(circle_at_78%_8%,rgba(16,185,129,0.12),transparent_25%),linear-gradient(180deg,#050608_0%,#0b1018_48%,#050608_100%)]" />
      <div className="financial-grid absolute inset-0 opacity-[0.22]" />
      <div className="noise-layer absolute inset-0 opacity-[0.08]" />
      <motion.div
        className="absolute left-[12%] top-[18%] h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
        animate={{ y: [0, 28, 0], x: [0, 18, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[8%] right-[9%] h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
        animate={{ y: [0, -26, 0], x: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function MarketRibbon({ policy, loading }: { policy: PolicyData | null; loading: boolean }) {
  const primary = [
    {
      label: "Repo Rate",
      value: policy ? `${policy.repoRate}%` : "--",
      delta: "+0 bps",
      tone: "info",
    },
    { label: "CRR", value: policy ? `${policy.crr}%` : "--", delta: "+0 bps", tone: "neutral" },
    { label: "SLR", value: policy ? `${policy.slr}%` : "--", delta: "+0 bps", tone: "neutral" },
    ...marketItems,
  ];

  return (
    <section className="border-b border-white/10 bg-[#0b1018]/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">
        {primary.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: loading ? 0.55 : 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className="min-w-[142px] rounded-lg border border-white/10 bg-white/[0.045] px-3 py-2"
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              {item.label}
            </div>
            <div className="mt-1 flex items-end justify-between gap-3">
              <span className="text-lg font-semibold text-white">{item.value}</span>
              <span className={`text-[11px] font-semibold ${toneClass(item.tone)}`}>
                {item.delta}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Hero({
  policy,
  loading,
  error,
  onRefresh,
  scenario,
}: {
  policy: PolicyData | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  scenario: { credit: number; bond: number; inr: number; confidence: number; risk: string };
}) {
  return (
    <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-6 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-10 lg:pt-16">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-cyan-100"
        >
          <Radio className="h-3.5 w-3.5" /> Live RBI status: {loading ? "Syncing" : "Connected"}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-normal text-white sm:text-6xl"
        >
          What happens if RBI changes policy?
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg"
        >
          Simulate repo, CRR, SLR and stance shifts, then generate AI reasoning for sector returns,
          bond yields, INR direction, credit growth and liquidity risk.
        </motion.p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <HeroMetric
            label="Current Repo"
            value={policy ? `${policy.repoRate}%` : "--"}
            icon={BadgeIndianRupee}
          />
          <HeroMetric
            label="Current CRR"
            value={policy ? `${policy.crr}%` : "--"}
            icon={Banknote}
          />
          <HeroMetric
            label="Current SLR"
            value={policy ? `${policy.slr}%` : "--"}
            icon={ShieldCheck}
          />
          <HeroMetric label="MPC Countdown" value="42d 09h" icon={Activity} />
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-white/10 bg-white/[0.045] py-3">
          <motion.div
            className="flex min-w-max gap-8 px-4 text-sm text-slate-300"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          >
            {[...macroTicker, ...macroTicker].map((item, index) => (
              <span key={`${item}-${index}`} className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> {item}
              </span>
            ))}
          </motion.div>
        </div>

        {error && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            <span>Could not load latest RBI data automatically.</span>
            <button onClick={onRefresh} className="font-bold underline">
              Refresh
            </button>
          </div>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.18, duration: 0.55 }}
        className="relative min-h-[520px] overflow-hidden rounded-lg border border-white/10 bg-[#111827]/72 p-4 shadow-2xl shadow-black/30 backdrop-blur-xl"
      >
        <IndiaMap />
        <FloatingCard
          className="left-4 top-4"
          label="AI Market Pulse"
          value="Rate-sensitive cyclicals stabilizing"
          tone="cyan"
        />
        <FloatingCard
          className="bottom-5 left-5"
          label="Credit Growth"
          value={`${scenario.credit.toFixed(1)}%`}
          tone="emerald"
        />
        <FloatingCard
          className="right-5 top-20"
          label="10Y Yield Model"
          value={`${scenario.bond.toFixed(2)}%`}
          tone="amber"
        />
        <div className="absolute bottom-5 right-5 w-[210px] rounded-lg border border-white/10 bg-black/30 p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-cyan-200" /> AI confidence
          </div>
          <div className="mt-3 flex items-center gap-4">
            <CircularProgress value={scenario.confidence} color="#22D3EE" size={72} />
            <div>
              <div className="text-sm font-semibold text-white">{scenario.risk} risk</div>
              <div className="mt-1 text-xs leading-5 text-slate-400">
                Scenario certainty from policy delta, breadth and macro stress.
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function HeroMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Landmark;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
      <div className="flex items-center justify-between text-slate-400">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">{label}</span>
        <Icon className="h-4 w-4 text-cyan-200" />
      </div>
      <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}

function IndiaMap() {
  const points = [
    { x: 50, y: 18 },
    { x: 44, y: 28 },
    { x: 56, y: 35 },
    { x: 40, y: 43 },
    { x: 60, y: 50 },
    { x: 48, y: 59 },
    { x: 54, y: 70 },
    { x: 45, y: 82 },
  ];
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.svg viewBox="0 0 360 430" className="h-[92%] w-[92%] text-cyan-200/70">
        <defs>
          <linearGradient id="indiaGlow" x1="0" x2="1">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.18" />
          </linearGradient>
        </defs>
        <motion.path
          d="M171 24 L202 40 L231 76 L222 112 L251 142 L230 169 L243 205 L218 242 L222 278 L199 314 L190 372 L170 404 L149 371 L142 321 L119 286 L126 248 L102 218 L112 181 L92 148 L122 116 L118 78 Z"
          fill="url(#indiaGlow)"
          stroke="currentColor"
          strokeWidth="1.5"
          animate={{ opacity: [0.62, 1, 0.62] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        />
        {points.map((point, index) => (
          <motion.circle
            key={`${point.x}-${point.y}`}
            cx={(point.x / 100) * 360}
            cy={(point.y / 100) * 430}
            r="4"
            fill={index % 2 ? "#34D399" : "#22D3EE"}
            animate={{ r: [3, 7, 3], opacity: [0.55, 1, 0.55] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: index * 0.2 }}
          />
        ))}
      </motion.svg>
    </div>
  );
}

function FloatingCard({
  label,
  value,
  tone,
  className,
}: {
  label: string;
  value: string;
  tone: string;
  className: string;
}) {
  return (
    <motion.div
      className={`absolute max-w-[230px] rounded-lg border border-white/10 bg-black/30 p-4 backdrop-blur-xl ${className}`}
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
        {label}
      </div>
      <div className={`mt-2 text-sm font-semibold ${toneClass(tone)}`}>{value}</div>
    </motion.div>
  );
}

function SectorSelector({
  selectedSectors,
  toggleSector,
  error,
}: {
  selectedSectors: string[];
  toggleSector: (sector: string) => void;
  error: string | null;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Sector Universe</h2>
          <p className="mt-1 text-sm text-slate-400">
            Choose impact models for the prediction run.
          </p>
        </div>
        <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
          {selectedSectors.length}/6
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {SECTORS.map((sector) => {
          const Icon = sectorIcons[sector];
          const active = selectedSectors.includes(sector);
          return (
            <button
              key={sector}
              type="button"
              onClick={() => toggleSector(sector)}
              aria-pressed={active}
              className={`group rounded-lg border p-4 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-300/40 ${
                active
                  ? "border-cyan-300/35 bg-cyan-300/10 shadow-[0_0_28px_rgba(34,211,238,0.08)]"
                  : "border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className={active ? "h-5 w-5 text-cyan-200" : "h-5 w-5 text-slate-500"} />
                <CheckCircle2
                  className={active ? "h-4 w-4 text-emerald-300" : "h-4 w-4 text-slate-700"}
                />
              </div>
              <div className="mt-4 font-semibold text-white">{sector}</div>
              <div className="mt-1 text-xs text-slate-500">Impact, risk, return, confidence</div>
            </button>
          );
        })}
      </div>
      {error && <div className="mt-3 text-sm text-rose-300">{error}</div>}
    </section>
  );
}

function Simulator(props: {
  repoChange: number;
  crrChange: number;
  slrChange: number;
  newStance: string;
  setRepoChange: (n: number) => void;
  setCrrChange: (n: number) => void;
  setSlrChange: (n: number) => void;
  setNewStance: (s: string) => void;
  scenario: { credit: number; bond: number; inr: number; confidence: number; risk: string };
  analyzing: boolean;
  onAnalyze: () => void;
}) {
  return (
    <section className="grid gap-4 rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl xl:grid-cols-[1fr_0.9fr]">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Policy Simulator</h2>
            <p className="mt-1 text-sm text-slate-400">
              Instantly reprice the scenario before running AI reasoning.
            </p>
          </div>
          <Sparkles className="h-5 w-5 text-cyan-200" />
        </div>
        <div className="mt-6 space-y-6">
          <SliderRow
            label="Repo Rate Change"
            value={props.repoChange}
            setValue={props.setRepoChange}
          />
          <SliderRow label="CRR Change" value={props.crrChange} setValue={props.setCrrChange} />
          <SliderRow label="SLR Change" value={props.slrChange} setValue={props.setSlrChange} />
          <div>
            <label htmlFor="policy-stance" className="text-sm font-semibold text-slate-200">
              Monetary Stance
            </label>
            <select
              id="policy-stance"
              value={props.newStance}
              onChange={(event) => props.setNewStance(event.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#050608] px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/20"
            >
              {STANCE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {[-50, -25, 0, 25, 50].map((bps) => (
              <button
                key={bps}
                type="button"
                onClick={() => props.setRepoChange(bps)}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-white"
              >
                {bps > 0 ? `+${bps}` : bps} bps
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-black/24 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Bot className="h-4 w-4 text-cyan-200" /> Live AI Predictions
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <PredictionTile
            label="Credit Growth"
            value={`${props.scenario.credit.toFixed(1)}%`}
            delta="model"
          />
          <PredictionTile
            label="10Y Bond Yield"
            value={`${props.scenario.bond.toFixed(2)}%`}
            delta="proj"
          />
          <PredictionTile label="USDINR" value={props.scenario.inr.toFixed(2)} delta="proj" />
          <PredictionTile label="Risk Level" value={props.scenario.risk} delta="AI" />
        </div>
        <div className="mt-5 rounded-lg border border-cyan-300/15 bg-cyan-300/10 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100">
            Economic certainty
          </div>
          <div className="mt-3 h-2 rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300"
              animate={{ width: `${props.scenario.confidence}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 18 }}
            />
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-400">
            Confidence adjusts as policy deltas become more extreme and sector breadth changes.
          </p>
        </div>
        <button
          onClick={props.onAnalyze}
          disabled={props.analyzing}
          className="premium-button mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-[#031016] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {props.analyzing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {props.analyzing ? "AI is pricing scenario" : "Predict Impact"}
        </button>
      </div>
    </section>
  );
}

function SliderRow({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (n: number) => void;
}) {
  const rangeId = useId();
  const clamp = (n: number) => Math.max(-100, Math.min(100, Math.round(n / 5) * 5));
  const pct = ((value + 100) / 200) * 100;
  const bg = `linear-gradient(to right, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.12) ${pct}%, rgba(255,255,255,0.06) ${pct}%, rgba(255,255,255,0.06) 100%)`;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <label htmlFor={rangeId} className="text-sm font-semibold text-slate-200">
          {label}
        </label>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-white">
          {value > 0 ? `+${value}` : value} bps
        </span>
      </div>
      <input
        id={rangeId}
        type="range"
        min={-100}
        max={100}
        step={5}
        value={value}
        onChange={(event) => setValue(clamp(Number(event.target.value)))}
        className="rbi-slider w-full"
        style={{ background: bg }}
      />
    </div>
  );
}

function PredictionTile({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
      <div className="mt-1 text-[11px] text-cyan-200">{delta}</div>
    </div>
  );
}

function ChartsSection({
  projectionData,
  scenario,
}: {
  projectionData: Array<Record<string, number | string>>;
  scenario: { credit: number; bond: number; inr: number };
}) {
  return (
    <section className="mx-auto mt-6 grid max-w-7xl gap-4 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Institutional Macro Charts</h2>
          <LineChart className="h-5 w-5 text-cyan-200" />
        </div>
        <div className="mt-5 h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projectionData}>
              <defs>
                <linearGradient id="yieldFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="month" stroke="#64748B" tickLine={false} axisLine={false} />
              <YAxis
                stroke="#64748B"
                tickLine={false}
                axisLine={false}
                domain={["dataMin - 0.1", "dataMax + 0.1"]}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="projectedYield"
                stroke="#22D3EE"
                fill="url(#yieldFill)"
                strokeWidth={2}
              />
              <Line type="monotone" dataKey="repo" stroke="#34D399" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <MacroProjection
          title="INR Projection"
          value={scenario.inr.toFixed(2)}
          icon={BadgeIndianRupee}
          trend="Stable carry bias"
        />
        <MacroProjection
          title="Credit Growth"
          value={`${scenario.credit.toFixed(1)}%`}
          icon={TrendingUp}
          trend="Policy-sensitive impulse"
        />
        <MacroProjection
          title="Bond Yield"
          value={`${scenario.bond.toFixed(2)}%`}
          icon={ChartCandlestick}
          trend="Curve repricing model"
        />
      </div>
    </section>
  );
}

function MacroProjection({
  title,
  value,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string;
  icon: typeof Landmark;
  trend: string;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <Icon className="h-5 w-5 text-cyan-200" />
        <ArrowUpRight className="h-4 w-4 text-emerald-300" />
      </div>
      <div className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
        {title}
      </div>
      <div className="mt-2 text-3xl font-semibold text-white">{value}</div>
      <div className="mt-2 text-sm text-slate-400">{trend}</div>
    </div>
  );
}

function ThinkingPanel() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="mx-auto mt-6 max-w-7xl px-4 sm:px-6"
    >
      <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-5 backdrop-blur-xl">
        <div className="flex items-center gap-3 text-cyan-50">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="font-semibold">
            AI is reasoning through the policy transmission chain
          </span>
        </div>
        <div className="mt-4 space-y-2">
          {[
            "Parsing MPC stance",
            "Repricing yield curve",
            "Estimating sector beta",
            "Drafting executive summary",
          ].map((step, index) => (
            <motion.div
              key={step}
              initial={{ width: "18%" }}
              animate={{ width: ["22%", "78%", "94%"] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: index * 0.2 }}
              className="h-2 rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300"
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function ResultsSection({
  result,
  scenario,
  projectionData,
  onDownloadPdf,
}: {
  result: AnalysisResult;
  scenario: { confidence: number; risk: string };
  projectionData: Array<Record<string, number | string>>;
  onDownloadPdf: () => void;
}) {
  return (
    <motion.section
      id="results"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="mx-auto mt-10 max-w-7xl space-y-6 px-4 pb-8 sm:px-6"
    >
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <ConfidencePanel confidence={scenario.confidence} risk={scenario.risk} />
        <AiExplanation result={result} />
      </div>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-white">Sector Impact Analysis</h2>
            <p className="mt-1 text-sm text-slate-400">
              Premium cards with outlook, return proxy, risk and confidence.
            </p>
          </div>
          <button
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-50"
          >
            <Download className="h-4 w-4" /> Download PDF
          </button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {result.sectors.map((sector, index) => (
            <SectorCard key={sector.sectorName} sector={sector} index={index} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
        <Timeline />
        <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
          <h2 className="text-xl font-semibold text-white">Sector Confidence Comparison</h2>
          <div className="mt-5">
            <ConfidenceBarChart sectors={result.sectors} />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-white">Credit Growth Timeline</h2>
        <div className="mt-5 h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projectionData}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="month" stroke="#64748B" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748B" tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="credit" fill="#34D399" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.section>
  );
}

function ConfidencePanel({ confidence, risk }: { confidence: number; risk: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
      <h2 className="text-xl font-semibold text-white">Confidence Score</h2>
      <div className="mt-6 flex items-center gap-6">
        <CircularProgress value={confidence} color="#34D399" size={116} thickness={9} />
        <div>
          <div className="text-sm font-semibold text-emerald-200">Economic certainty meter</div>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            The model sees {risk.toLowerCase()} policy risk with supporting evidence from yield
            repricing, liquidity assumptions and sector breadth.
          </p>
        </div>
      </div>
    </div>
  );
}

function AiExplanation({ result }: { result: AnalysisResult }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-xl font-semibold text-white">
        <Bot className="h-5 w-5 text-cyan-200" /> AI Policy Interpretation
      </div>
      <div className="mt-5 rounded-lg border border-white/10 bg-black/24 p-4">
        <p className="text-sm leading-7 text-slate-300">{result.executiveSummary}</p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <MacroCard
          title="INR"
          direction={result.inrImpact.direction}
          explanation={result.inrImpact.explanation}
        />
        <MacroCard
          title="Credit"
          direction={result.creditGrowthOutlook.direction}
          explanation={result.creditGrowthOutlook.explanation}
        />
        <MacroCard
          title="Liquidity"
          direction={result.liquidityImpact.direction}
          explanation={result.liquidityImpact.explanation}
        />
      </div>
      <div className="mt-4 space-y-2">
        {result.keyRisks.map((risk, index) => (
          <div
            key={risk}
            className="flex gap-3 rounded-lg border border-amber-300/15 bg-amber-300/10 p-3 text-sm text-amber-50"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
            <span>
              {index + 1}. {risk}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MacroCard({
  title,
  direction,
  explanation,
}: {
  title: string;
  direction: string;
  explanation: string;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-white">{title}</div>
        {direction.toLowerCase().includes("weak") ||
        direction.toLowerCase().includes("contract") ? (
          <ArrowDownRight className="h-4 w-4 text-rose-300" />
        ) : (
          <ArrowUpRight className="h-4 w-4 text-emerald-300" />
        )}
      </div>
      <div className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-cyan-200">
        {direction}
      </div>
      <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-400">{explanation}</p>
    </div>
  );
}

function SectorCard({ sector, index }: { sector: SectorImpact; index: number }) {
  const Icon = sectorIcons[sector.sectorName] || Landmark;
  const spark = Array.from({ length: 7 }, (_, i) => ({
    x: i,
    y:
      sector.verdict === "Positive"
        ? 32 + i * 5 + (i % 2) * 6
        : sector.verdict === "Negative"
          ? 66 - i * 4 + (i % 2) * 5
          : 48 + (i % 2) * 8,
  }));
  const returnProxy =
    sector.verdict === "Positive" ? "+4.8%" : sector.verdict === "Negative" ? "-3.1%" : "+0.7%";
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -5 }}
      className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]">
            <Icon className="h-5 w-5 text-cyan-200" />
          </div>
          <div>
            <h3 className="font-semibold text-white">{sector.sectorName}</h3>
            <div className="text-xs text-slate-500">Current outlook: {sector.verdict}</div>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${verdictClass(sector.verdict)}`}
        >
          {sector.verdict}
        </span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        <MiniMetric label="Return" value={returnProxy} />
        <MiniMetric
          label="Risk"
          value={
            sector.verdict === "Neutral" ? "Med" : sector.verdict === "Positive" ? "Low" : "High"
          }
        />
        <MiniMetric label="Score" value={`${sector.confidenceScore}`} />
      </div>
      <svg viewBox="0 0 160 70" className="mt-5 h-16 w-full overflow-visible">
        <polyline
          points={spark.map((p) => `${(p.x / 6) * 160},${70 - p.y}`).join(" ")}
          fill="none"
          stroke={VERDICT_HEX[sector.verdict]}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="mt-3 text-sm leading-6 text-slate-400">{sector.impactExplanation}</p>
    </motion.div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 font-semibold text-white">{value}</div>
    </div>
  );
}

function Timeline() {
  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-5 backdrop-blur-xl">
      <h2 className="text-xl font-semibold text-white">Transmission Timeline</h2>
      <div className="mt-5 space-y-3">
        {timelineSteps.map((step, index) => (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.08 }}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-sm font-bold text-cyan-100">
              {index + 1}
            </div>
            <div className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white">
              {step}
            </div>
            <ChevronRight className="h-4 w-4 text-slate-600" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ onAnalyze }: { onAnalyze: () => void }) {
  return (
    <section className="mx-auto mt-8 max-w-7xl px-4 pb-16 sm:px-6">
      <div className="rounded-lg border border-white/10 bg-[#111827]/72 p-8 text-center backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 text-cyan-100">
          <Waves className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold text-white">Awaiting policy scenario</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400">
          Adjust the simulator and run a prediction to unlock AI reasoning, confidence evidence,
          sector cards and the transmission timeline.
        </p>
        <button
          onClick={onAnalyze}
          className="premium-button mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-[#031016]"
        >
          <Sparkles className="h-4 w-4" /> Run prediction
        </button>
      </div>
    </section>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-[#050608]/95 px-3 py-2 text-xs shadow-xl">
      <div className="mb-1 font-semibold text-white">{label}</div>
      {payload.map((item) => (
        <div key={item.name} className="text-slate-300">
          {item.name}: <span className="font-semibold text-cyan-100">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#050608]">
      <div className="mx-auto max-w-7xl px-4 py-8 text-center text-xs text-slate-500 sm:px-6">
        Built by Shikhar Tripathi | Equity and AI Research Analyst | inform.shikhar@gmail.com
      </div>
    </footer>
  );
}

function toneClass(tone: string) {
  if (tone === "emerald" || tone === "positive") return "text-emerald-300";
  if (tone === "amber" || tone === "warning") return "text-amber-200";
  if (tone === "cyan" || tone === "info") return "text-cyan-200";
  return "text-slate-300";
}

function verdictClass(verdict: string) {
  if (verdict === "Positive")
    return "bg-emerald-300/10 text-emerald-200 border border-emerald-300/20";
  if (verdict === "Negative") return "bg-rose-300/10 text-rose-200 border border-rose-300/20";
  return "bg-cyan-300/10 text-cyan-200 border border-cyan-300/20";
}
