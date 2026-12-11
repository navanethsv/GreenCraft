import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#143D2B] text-[#FAF8F3] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Leaf className="w-5 h-5 text-[#C89B3C]" />
            <span className="font-bold text-lg">GreenCraft B2B</span>
          </div>
          <p className="text-sm text-[#FAF8F3]/75 leading-relaxed">
            AI-assisted sustainable corporate gifting for Indian enterprises. Custom hampers,
            transparent GST quotations, and trackable bulk fulfillment.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C89B3C] mb-3">
            Platform
          </h3>
          <ul className="space-y-2 text-sm text-[#FAF8F3]/80">
            <li><Link to="/products" className="hover:text-white">Product Catalogue</Link></li>
            <li><Link to="/ai-assistant" className="hover:text-white">AI Gift Assistant</Link></li>
            <li><Link to="/builder" className="hover:text-white">Custom Hamper Builder</Link></li>
            <li><Link to="/dashboard" className="hover:text-white">Buyer Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C89B3C] mb-3">
            B2B Terms & Notice
          </h3>
          <p className="text-xs text-[#FAF8F3]/75 leading-relaxed">
            Offline B2B settlement (NEFT / RTGS / Corporate PO). Illustrative pricing rates, GST
            slabs, and sample eco certifications are configured for demonstration.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-[#FAF8F3]/60">
        GreenCraft Corporate Gifting Platform — B2B Demo Build
      </div>
    </footer>
  );
}
