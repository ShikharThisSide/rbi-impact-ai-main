import { supabase } from "@/integrations/supabase/client";

export interface PolicyData {
  repoRate: number;
  crr: number;
  slr: number;
  stance: string;
  policyDate: string;
}

export interface SectorImpact {
  sectorName: string;
  verdict: "Positive" | "Negative" | "Neutral";
  impactExplanation: string;
  confidenceScore: number;
}

export interface DirectionalImpact {
  explanation: string;
  direction: string;
}

export interface AnalysisResult {
  sectors: SectorImpact[];
  inrImpact: DirectionalImpact;
  creditGrowthOutlook: DirectionalImpact;
  liquidityImpact: DirectionalImpact;
  keyRisks: string[];
  executiveSummary: string;
  policyDate: string;
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("rbi-analyze", { body });
  if (error) throw new Error(error.message || "Edge function error");
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export function fetchLatestPolicy(): Promise<PolicyData> {
  return invoke<PolicyData>({ action: "policy" });
}

export interface AnalyzeInput {
  policy: PolicyData;
  repoChange: number;
  crrChange: number;
  slrChange: number;
  newStance: string;
  sectors: string[];
}

export function runAnalysis(input: AnalyzeInput): Promise<AnalysisResult> {
  return invoke<AnalysisResult>({
    action: "analyze",
    repoRate: input.policy.repoRate,
    crr: input.policy.crr,
    slr: input.policy.slr,
    stance: input.policy.stance,
    policyDate: input.policy.policyDate,
    repoChange: input.repoChange,
    crrChange: input.crrChange,
    slrChange: input.slrChange,
    newStance: input.newStance,
    sectors: input.sectors,
  });
}
