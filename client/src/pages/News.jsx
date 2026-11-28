import { useState } from "react";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { useApi } from "../lib/api";
import { ago } from "../lib/format";
import { Button, Card, Empty, PageHeader, Skeletons, Tabs } from "../components/ui";

export default function News() {
  const [topic, setTopic] = useState("all");
  const q = useApi(`/market/news?topic=${topic}`, { staleTime: 600000 });
  return (
    <div className="wrap py-12">
      <PageHeader title="Property news" text="Recent headlines on Pakistan's property market, gathered with SerpApi." actions={<Button to="/insights" variant="outline">Market insights</Button>} />
      <Tabs value={topic} onChange={setTopic} options={[["all", "All"], ["lahore", "Lahore"], ["karachi", "Karachi"], ["islamabad", "Islamabad"], ["policy", "Tax and policy"]]} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
        {q.isPending && <Skeletons n={6} className="h-44" />}
        {q.isError && <Empty icon={Newspaper} title="News is unavailable" text={q.error.message} action={<Button variant="outline" onClick={() => q.refetch()}>Try again</Button>} />}
        {q.data?.headlines.length === 0 && <Empty icon={Newspaper} title="No headlines found" />}
        {q.data?.headlines.map((h) => (
          <Card as="a" key={h.link} href={h.link} target="_blank" rel="noopener noreferrer" className="group p-5 flex flex-col hover:shadow-lift hover:-translate-y-1 transition-all">
            {h.image && <img src={h.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} className="w-full h-36 object-cover rounded-xl mb-4 bg-soft" />}
            <p className="text-sm font-semibold text-gold-ink">{h.source}</p>
            <h2 className="font-bold text-lg leading-snug mt-2 group-hover:text-brand">{h.title}</h2>
            <p className="flex items-center justify-between text-sm text-muted mt-auto pt-4"><span>{h.date?.split(",")[0]}</span><ArrowUpRight className="w-5 h-5" /></p>
          </Card>
        ))}
      </div>
      {q.data && <p className="text-sm text-muted mt-6">Updated {ago(q.data.cachedAt)}. Links open the publisher's site.</p>}
    </div>
  );
}
