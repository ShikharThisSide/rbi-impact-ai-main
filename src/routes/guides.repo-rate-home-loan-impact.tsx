import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/guides/repo-rate-home-loan-impact")({
  head: () => ({
    meta: [
      { title: "RBI Repo Rate Impact on Home Loan EMIs — 2026 Guide & Calculator" },
      {
        name: "description",
        content:
          "How RBI repo rate changes flow into floating home loan EMIs. See the live impact of 25bps and 50bps moves on ₹30L and ₹50L loans with our EMI calculator.",
      },
      { name: "keywords", content: "rbi repo rate, repo rate today, home loan emi, floating rate home loan, repo rate impact" },
      { property: "og:title", content: "RBI Repo Rate Impact on Home Loan EMIs — 2026 Guide & Calculator" },
      {
        property: "og:description",
        content:
          "See exactly how a 25bps or 50bps RBI repo rate change shifts your home loan EMI. Free EMI calculator + plain-English explainer.",
      },
      { property: "og:url", content: "https://rbi-impact-ai.lovable.app/guides/repo-rate-home-loan-impact" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "RBI Repo Rate Impact on Home Loan EMIs" },
      {
        name: "twitter:description",
        content: "How RBI repo rate changes flow into floating home loan EMIs. Calculator included.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://rbi-impact-ai.lovable.app/guides/repo-rate-home-loan-impact" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "RBI Repo Rate Impact on Home Loan EMIs — 2026 Guide & Calculator",
          description:
            "How RBI repo rate changes flow into floating home loan EMIs, with a calculator for 25bps and 50bps moves on ₹30L and ₹50L loans.",
          author: { "@type": "Organization", name: "RBI Impact AI" },
          publisher: { "@type": "Organization", name: "RBI Impact AI" },
          mainEntityOfPage: "https://rbi-impact-ai.lovable.app/guides/repo-rate-home-loan-impact",
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "What is the RBI repo rate today?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "The repo rate is the rate at which the RBI lends short-term funds to commercial banks. It is reviewed by the Monetary Policy Committee (MPC) every two months. For the live rate, check the MPC announcement on rbi.org.in.",
              },
            },
            {
              "@type": "Question",
              name: "How does a repo rate cut affect my home loan EMI?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "If your home loan is on a floating rate linked to an external benchmark (most repo-linked loans), a repo rate cut of 25bps typically reduces your interest rate by 25bps within one reset cycle, lowering your EMI or shortening tenure.",
              },
            },
            {
              "@type": "Question",
              name: "Does a repo rate change affect fixed-rate home loans?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. Fixed-rate loans keep the same EMI for the agreed period. Only floating-rate loans (EBLR / repo-linked / MCLR) move with the repo rate.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: GuidePage,
});

function emi(principal: number, annualRatePct: number, years: number): number {
  const r = annualRatePct / 12 / 100;
  const n = years * 12;
  if (r === 0) return principal / n;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

function inr(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

function GuidePage() {
  const [principal, setPrincipal] = useState(5000000); // 50L
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  const baseEmi = useMemo(() => emi(principal, rate, years), [principal, rate, years]);
  const emiMinus25 = useMemo(() => emi(principal, rate - 0.25, years), [principal, rate, years]);
  const emiMinus50 = useMemo(() => emi(principal, rate - 0.5, years), [principal, rate, years]);
  const emiPlus25 = useMemo(() => emi(principal, rate + 0.25, years), [principal, rate, years]);
  const emiPlus50 = useMemo(() => emi(principal, rate + 0.5, years), [principal, rate, years]);

  const scenarios: Array<{ label: string; emi: number; delta: number; tone: string }> = [
    { label: "−50 bps cut", emi: emiMinus50, delta: emiMinus50 - baseEmi, tone: "text-green-700" },
    { label: "−25 bps cut", emi: emiMinus25, delta: emiMinus25 - baseEmi, tone: "text-green-700" },
    { label: "No change", emi: baseEmi, delta: 0, tone: "text-gray-700" },
    { label: "+25 bps hike", emi: emiPlus25, delta: emiPlus25 - baseEmi, tone: "text-red-700" },
    { label: "+50 bps hike", emi: emiPlus50, delta: emiPlus50 - baseEmi, tone: "text-red-700" },
  ];

  return (
    <div className="min-h-screen bg-white text-foreground">
      <header className="sticky top-0 z-40 bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-[20px] font-extrabold tracking-tight text-primary">
            RBI Impact AI
          </Link>
          <Link to="/" className="text-sm font-semibold text-primary hover:underline">
            ← Home
          </Link>
        </div>
      </header>

      <article className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Guide · Monetary Policy</p>
        <h1 className="mt-2 text-4xl md:text-5xl font-extrabold tracking-tight">
          RBI Repo Rate Impact on Home Loan EMIs
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          When the RBI moves the repo rate, your floating-rate home loan EMI moves with it — usually within one reset
          cycle. This guide breaks down the link in plain English and lets you model the rupee impact on a ₹30L or ₹50L
          loan.
        </p>

        <nav className="mt-8 rounded-2xl border border-border bg-muted/30 p-5 text-sm">
          <p className="font-semibold mb-2">On this page</p>
          <ul className="space-y-1 list-disc pl-5 text-muted-foreground">
            <li><a className="hover:text-primary" href="#what-is-repo-rate">What is the repo rate?</a></li>
            <li><a className="hover:text-primary" href="#how-it-flows">How repo rate flows into your EMI</a></li>
            <li><a className="hover:text-primary" href="#calculator">EMI impact calculator</a></li>
            <li><a className="hover:text-primary" href="#examples">Worked examples: ₹30L and ₹50L</a></li>
            <li><a className="hover:text-primary" href="#what-to-do">What borrowers should do</a></li>
            <li><a className="hover:text-primary" href="#faq">FAQ</a></li>
          </ul>
        </nav>

        <section id="what-is-repo-rate" className="mt-12">
          <h2 className="text-2xl font-bold">What is the RBI repo rate?</h2>
          <p className="mt-3 text-base leading-relaxed">
            The <strong>repo rate</strong> is the interest rate at which the Reserve Bank of India lends short-term
            liquidity to commercial banks against government securities. It is the RBI's primary lever for steering
            inflation and growth, and is reviewed every two months by the six-member <strong>Monetary Policy Committee
            (MPC)</strong>. A cut signals an accommodative stance (cheaper money, support growth); a hike signals a
            hawkish stance (cool inflation).
          </p>
        </section>

        <section id="how-it-flows" className="mt-10">
          <h2 className="text-2xl font-bold">How a repo rate change flows into your home loan EMI</h2>
          <p className="mt-3 text-base leading-relaxed">
            Since October 2019, the RBI has required banks to link new floating-rate retail loans to an{" "}
            <strong>external benchmark</strong> — almost universally the repo rate. These are called{" "}
            <strong>EBLR</strong> (External Benchmark Lending Rate) or <strong>repo-linked</strong> loans. Your effective
            rate is:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-muted/40 p-4 text-sm">
{`Home Loan Rate = Repo Rate + Spread (bank margin + credit risk premium)`}
          </pre>
          <p className="mt-3 text-base leading-relaxed">
            Banks must reset this rate at least once every three months. So a 25bps repo cut typically reaches your
            EMI within 90 days — either as a lower EMI (most banks' default) or a shorter tenure (you can request this).
          </p>
          <p className="mt-3 text-base leading-relaxed">
            <strong>MCLR-linked loans</strong> (older, pre-2019) react more slowly — transmission is partial and
            depends on the bank's cost of funds. <strong>Fixed-rate loans</strong> do not react at all for the locked
            period.
          </p>
        </section>

        <section id="calculator" className="mt-12">
          <h2 className="text-2xl font-bold">EMI impact calculator</h2>
          <p className="mt-3 text-base leading-relaxed">
            Plug in your loan and see how a 25bps or 50bps repo move would shift your EMI. Assumes a fully repo-linked
            floating rate loan with same-cycle transmission.
          </p>

          <div className="mt-6 rounded-2xl border border-border p-6 bg-white shadow-sm">
            <div className="grid gap-4 md:grid-cols-3">
              <label className="block">
                <span className="text-sm font-semibold text-foreground">Loan amount (₹)</span>
                <input
                  type="number"
                  min={100000}
                  step={100000}
                  value={principal}
                  onChange={(e) => setPrincipal(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm"
                />
                <span className="mt-1 block text-xs text-muted-foreground">{inr(principal)}</span>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-foreground">Current rate (% p.a.)</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  step={0.05}
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-foreground">Tenure (years)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  step={1}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-border">
                    <th className="py-2 font-semibold">Scenario</th>
                    <th className="py-2 font-semibold">New rate</th>
                    <th className="py-2 font-semibold">Monthly EMI</th>
                    <th className="py-2 font-semibold">Δ vs current</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((s, i) => {
                    const newRate =
                      s.label === "−50 bps cut" ? rate - 0.5 :
                      s.label === "−25 bps cut" ? rate - 0.25 :
                      s.label === "+25 bps hike" ? rate + 0.25 :
                      s.label === "+50 bps hike" ? rate + 0.5 : rate;
                    return (
                      <tr key={i} className="border-b border-border/60">
                        <td className="py-3 font-medium">{s.label}</td>
                        <td className="py-3">{newRate.toFixed(2)}%</td>
                        <td className="py-3 font-semibold">{inr(s.emi)}</td>
                        <td className={`py-3 font-semibold ${s.tone}`}>
                          {s.delta === 0 ? "—" : `${s.delta > 0 ? "+" : ""}${inr(s.delta)}/mo`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="examples" className="mt-12">
          <h2 className="text-2xl font-bold">Worked examples</h2>
          <p className="mt-3 text-base leading-relaxed">
            Using a starting rate of <strong>8.50% p.a.</strong> over <strong>20 years</strong>:
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-border p-5">
              <p className="text-sm font-semibold text-muted-foreground">₹30 lakh home loan</p>
              <p className="mt-1 text-2xl font-bold">{inr(emi(3000000, 8.5, 20))} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
              <ul className="mt-3 text-sm space-y-1.5">
                <li>25bps cut → {inr(emi(3000000, 8.25, 20))} <span className="text-green-700 font-semibold">(saves {inr(emi(3000000, 8.5, 20) - emi(3000000, 8.25, 20))}/mo)</span></li>
                <li>50bps cut → {inr(emi(3000000, 8.0, 20))} <span className="text-green-700 font-semibold">(saves {inr(emi(3000000, 8.5, 20) - emi(3000000, 8.0, 20))}/mo)</span></li>
                <li>25bps hike → {inr(emi(3000000, 8.75, 20))} <span className="text-red-700 font-semibold">(+{inr(emi(3000000, 8.75, 20) - emi(3000000, 8.5, 20))}/mo)</span></li>
                <li>50bps hike → {inr(emi(3000000, 9.0, 20))} <span className="text-red-700 font-semibold">(+{inr(emi(3000000, 9.0, 20) - emi(3000000, 8.5, 20))}/mo)</span></li>
              </ul>
            </div>
            <div className="rounded-2xl border border-border p-5">
              <p className="text-sm font-semibold text-muted-foreground">₹50 lakh home loan</p>
              <p className="mt-1 text-2xl font-bold">{inr(emi(5000000, 8.5, 20))} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
              <ul className="mt-3 text-sm space-y-1.5">
                <li>25bps cut → {inr(emi(5000000, 8.25, 20))} <span className="text-green-700 font-semibold">(saves {inr(emi(5000000, 8.5, 20) - emi(5000000, 8.25, 20))}/mo)</span></li>
                <li>50bps cut → {inr(emi(5000000, 8.0, 20))} <span className="text-green-700 font-semibold">(saves {inr(emi(5000000, 8.5, 20) - emi(5000000, 8.0, 20))}/mo)</span></li>
                <li>25bps hike → {inr(emi(5000000, 8.75, 20))} <span className="text-red-700 font-semibold">(+{inr(emi(5000000, 8.75, 20) - emi(5000000, 8.5, 20))}/mo)</span></li>
                <li>50bps hike → {inr(emi(5000000, 9.0, 20))} <span className="text-red-700 font-semibold">(+{inr(emi(5000000, 9.0, 20) - emi(5000000, 8.5, 20))}/mo)</span></li>
              </ul>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            Over a 20-year tenure, a 50bps cut on a ₹50L loan compounds to roughly{" "}
            <strong>{inr((emi(5000000, 8.5, 20) - emi(5000000, 8.0, 20)) * 12 * 20)}</strong> in lifetime interest savings.
          </p>
        </section>

        <section id="what-to-do" className="mt-12">
          <h2 className="text-2xl font-bold">What borrowers should do around MPC meetings</h2>
          <ul className="mt-3 space-y-3 text-base leading-relaxed list-disc pl-6">
            <li>
              <strong>Check your reset date.</strong> The cut only reaches your EMI on the next reset (typically every
              3 months). Ask your bank when yours falls.
            </li>
            <li>
              <strong>Choose: lower EMI or shorter tenure.</strong> Most banks default to lower EMI. Asking for the
              tenure-reduction option saves dramatically more over the loan's life.
            </li>
            <li>
              <strong>If you're on MCLR or base rate</strong>, transmission is slower and incomplete. Refinancing to
              an EBLR loan after a cycle of cuts often pays back in months.
            </li>
            <li>
              <strong>If rates are rising</strong>, prepaying even ₹1L–₹2L early kills disproportionate interest on a
              long-tenure loan.
            </li>
          </ul>
        </section>

        <section id="faq" className="mt-12">
          <h2 className="text-2xl font-bold">FAQ</h2>
          <div className="mt-5 space-y-5">
            <div>
              <h3 className="font-semibold">What is the RBI repo rate today?</h3>
              <p className="mt-1 text-base text-muted-foreground">
                The repo rate is set by the MPC every two months. For the current rate, check the latest MPC statement
                on rbi.org.in, or run a live analysis on the{" "}
                <Link to="/" className="text-primary hover:underline">RBI Impact AI homepage</Link>.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">How does a repo rate cut affect my home loan EMI?</h3>
              <p className="mt-1 text-base text-muted-foreground">
                On a repo-linked loan, a 25bps cut typically reduces your interest rate by 25bps within one reset cycle.
                Use the calculator above for the rupee figure.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">Does a repo rate change affect fixed-rate home loans?</h3>
              <p className="mt-1 text-base text-muted-foreground">
                No — fixed-rate loans keep the same EMI for the contracted period. Only EBLR, repo-linked, and (partially)
                MCLR loans move with the repo rate.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">How long does the rate change take to reflect?</h3>
              <p className="mt-1 text-base text-muted-foreground">
                For repo-linked loans, within the next reset cycle — typically up to 3 months. MCLR loans can lag 6–12
                months and transmission is often partial.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-14 rounded-2xl border border-primary/20 bg-primary/5 p-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Try it live</p>
          <h3 className="mt-2 text-xl font-bold">Model the next MPC decision across sectors</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Run a What-If scenario on the next RBI policy meeting and see the impact on Banking, NBFC, Real Estate,
            Auto, FMCG and IT.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
          >
            Open RBI Impact AI →
          </Link>
        </div>

        <p className="mt-10 text-xs text-muted-foreground">
          Disclaimer: This guide is for educational purposes only and is not financial advice. EMI calculations are
          indicative; your bank's actual reset cycle, spread, and transmission may differ.
        </p>
      </article>
    </div>
  );
}
