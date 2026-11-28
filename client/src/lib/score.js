// A simple risk reading made only from a listing's own data. It is a guide for
// comparing listings, not a forecast and not advice.
const BIG = ["Karachi", "Lahore", "Islamabad"];

export function riskOf(p) {
  const factors = [
    { name: "Income target", risk: p.expectedYield >= 10.5 ? 3 : p.expectedYield >= 8.5 ? 2 : 1, why: p.expectedYield >= 10.5 ? "A high projected yield usually means more uncertainty." : p.expectedYield >= 8.5 ? "The projected yield is in the middle of the range." : "The projected yield is modest." },
    p.category === "Residential Plot"
      ? { name: "Occupancy", risk: 3, why: "A plot earns no rent until it is built on." }
      : { name: "Occupancy", risk: p.occupancy >= 94 ? 1 : p.occupancy >= 88 ? 2 : 3, why: `${p.occupancy}% of the space is let.` },
    { name: "Property type", risk: p.category === "Residential Plot" ? 3 : p.category === "Commercial Plot" ? 2 : 1, why: p.category.includes("Plot") ? "Commercial space and plots depend more on the economy." : "Homes tend to have steadier demand." },
    { name: "City", risk: BIG.includes(p.city) ? 1 : 2, why: BIG.includes(p.city) ? "A large, active property market." : "A smaller market, where resale can take longer." },
    { name: "Funding", risk: p.percentFunded >= 60 ? 1 : p.percentFunded >= 25 ? 2 : 3, why: `${p.percentFunded.toFixed(0)}% of the target is raised.` },
  ];
  const avg = factors.reduce((s, f) => s + f.risk, 0) / factors.length;
  const level = avg < 1.6 ? "Lower" : avg < 2.2 ? "Medium" : "Higher";
  return { level, score: avg, factors, tone: level === "Lower" ? "good" : level === "Medium" ? "warn" : "bad" };
}
