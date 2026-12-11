import { Link } from 'react-router-dom';
import { Sparkles, Package, FileText, Truck, Leaf, ArrowRight, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#143D2B] via-[#184833] to-[#0F2E20] text-[#FAF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C89B3C]/20 border border-[#C89B3C]/40 text-[#E8D5A3] text-xs font-semibold tracking-wide uppercase mb-5">
              <Leaf className="w-3.5 h-3.5" />
              Sustainable B2B Corporate Gifting
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
              Curate Eco-Conscious Corporate Hampers in Minutes
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#FAF8F3]/80 leading-relaxed">
              Use our AI Gift Assistant to generate budget-optimized Diwali, onboarding, and client
              kits from verified Indian suppliers—complete with live Eco Scores, GST PDF
              quotations, and multi-address bulk dispatch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/ai-assistant"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C89B3C] text-[#143D2B] font-semibold hover:bg-[#d8ab4c] transition shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                Try AI Gift Assistant
              </Link>
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#FAF8F3]/30 text-[#FAF8F3] font-semibold hover:bg-white/10 transition"
              >
                <Package className="w-4 h-4" />
                Open Hamper Builder
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-[#E8D5A3] font-medium hover:underline"
              >
                Browse Catalogue <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="bg-[#FAF8F3] text-[#143D2B] rounded-2xl p-6 sm:p-8 shadow-2xl border border-[#C89B3C]/30">
            <div className="flex items-center justify-between border-b border-[#143D2B]/10 pb-4 mb-5">
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-[#C89B3C]">
                  Sample Bulk Workflow
                </p>
                <h2 className="text-xl font-bold">300 Diwali Gift Hampers</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#143D2B] text-[#FAF8F3] text-xs font-bold">
                Eco Score 84/100
              </span>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between py-1.5 border-b border-[#143D2B]/10">
                <span>AI Budget Target (Products + Box)</span>
                <span className="font-semibold">₹1,200 / hamper</span>
              </li>
              <li className="flex items-center justify-between py-1.5 border-b border-[#143D2B]/10">
                <span>Bulk Discount (100+ Hampers)</span>
                <span className="font-semibold text-emerald-700">5% Applied</span>
              </li>
              <li className="flex items-center justify-between py-1.5 border-b border-[#143D2B]/10">
                <span>GST Breakdown & Branding</span>
                <span className="font-semibold">Itemized PDF Quote</span>
              </li>
              <li className="flex items-center justify-between py-1.5">
                <span>Payment & Fulfillment</span>
                <span className="font-semibold">Offline PO + Multi-City</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Workflow highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-[#143D2B]">Built for Enterprise Procurement</h2>
          <p className="mt-2 text-[#143D2B]/70">
            Every price, stock count, and sustainability score is validated deterministically on our
            server.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Sparkles,
              title: 'AI + Budget Optimizer',
              desc: 'Ask in plain English or fill specs. Server validates real inventory and trims over-budget options.',
            },
            {
              icon: Leaf,
              title: 'Transparent Eco Score',
              desc: '0–100 score computed purely from recycled %, reusability, biodegradability & plastic-free packaging.',
            },
            {
              icon: FileText,
              title: 'Instant PDF Quotations',
              desc: 'Itemized GST per product rate, bulk discounts (5% / 10%), 15-day validity & price snapshots.',
            },
            {
              icon: Truck,
              title: 'Multi-Address Bulk Orders',
              desc: 'Split dispatches across offices, track live production milestones, and reorder in one click.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-2xl p-6 border border-[#143D2B]/10 shadow-sm hover:shadow-md transition"
            >
              <div className="w-11 h-11 rounded-xl bg-[#143D2B]/10 text-[#143D2B] flex items-center justify-center mb-4">
                <item.icon className="w-5 h-5 text-[#143D2B]" />
              </div>
              <h3 className="font-bold text-lg text-[#143D2B]">{item.title}</h3>
              <p className="mt-2 text-sm text-[#143D2B]/70 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-[#EFE9DA] border border-[#C89B3C]/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#143D2B] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-[#143D2B]">Ready to plan your next corporate gifting campaign?</h3>
              <p className="text-sm text-[#143D2B]/75">
                Start with one of our 5 curated templates or describe your requirements to the AI assistant.
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="shrink-0 px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E]"
          >
            Create Buyer Account
          </Link>
        </div>
      </section>
    </div>
  );
}
