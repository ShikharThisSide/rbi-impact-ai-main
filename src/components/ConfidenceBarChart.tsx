import { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { SectorImpact } from "@/lib/rbi-api";

interface Props {
  sectors: SectorImpact[];
}

const VERDICT_COLOR: Record<string, string> = {
  Positive: "#16A34A",
  Negative: "#DC2626",
  Neutral: "#6B7280",
};

export default function ConfidenceBarChart({ sectors }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !wrapRef.current || sectors.length === 0) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const containerWidth = wrapRef.current.clientWidth;
    const width = Math.max(containerWidth, 360);
    const rowH = 44;
    const height = sectors.length * rowH + 50;
    const margin = { top: 20, right: 60, bottom: 24, left: 110 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("width", "100%").attr("height", height);

    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleLinear().domain([0, 100]).range([0, innerW]);
    const y = d3
      .scaleBand<string>()
      .domain(sectors.map((s) => s.sectorName))
      .range([0, innerH])
      .padding(0.3);

    // X axis
    g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(5)
          .tickFormat((d) => `${d}`),
      )
      .selectAll("text")
      .attr("fill", "#94A3B8")
      .style("font-size", "11px");

    // Y axis
    g.append("g")
      .call(d3.axisLeft(y))
      .selectAll("text")
      .attr("fill", "#E2E8F0")
      .style("font-size", "12px")
      .style("font-weight", "600");

    g.selectAll(".domain").attr("stroke", "rgba(255,255,255,0.1)");
    g.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.1)");

    // Background tracks
    g.selectAll(".track")
      .data(sectors)
      .enter()
      .append("rect")
      .attr("x", 0)
      .attr("y", (d) => y(d.sectorName)!)
      .attr("width", innerW)
      .attr("height", y.bandwidth())
      .attr("rx", 6)
      .attr("fill", "rgba(255,255,255,0.08)");

    // Bars
    const bars = g
      .selectAll(".bar")
      .data(sectors)
      .enter()
      .append("rect")
      .attr("x", 0)
      .attr("y", (d) => y(d.sectorName)!)
      .attr("height", y.bandwidth())
      .attr("rx", 6)
      .attr("fill", (d) => VERDICT_COLOR[d.verdict] || "#6B7280")
      .attr("width", 0);

    bars
      .transition()
      .duration(600)
      .ease(d3.easeCubicOut)
      .attr("width", (d) => x(d.confidenceScore));

    // Labels at end
    g.selectAll(".label")
      .data(sectors)
      .enter()
      .append("text")
      .attr("x", (d) => x(d.confidenceScore) + 6)
      .attr("y", (d) => y(d.sectorName)! + y.bandwidth() / 2)
      .attr("dy", "0.35em")
      .style("font-size", "12px")
      .style("font-weight", "700")
      .style("fill", "#E2E8F0")
      .style("opacity", 0)
      .text((d) => `${d.confidenceScore}%`)
      .transition()
      .delay(500)
      .duration(300)
      .style("opacity", 1);
  }, [sectors]);

  return (
    <div ref={wrapRef} className="w-full overflow-x-auto">
      <svg ref={svgRef} />
    </div>
  );
}
