import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#143D2B]/10 text-[#143D2B] flex items-center justify-center mb-4">
        <Compass className="w-8 h-8 text-[#C89B3C]" />
      </div>
      <h1 className="text-4xl font-bold text-[#143D2B]">404 — Page Not Found</h1>
      <p className="mt-2 text-sm text-[#143D2B]/70 max-w-md">
        The gifting page or quotation you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1F573E]"
        >
          Back to Home
        </Link>
        <Link
          to="/products"
          className="px-5 py-2.5 rounded-xl border border-[#143D2B]/20 text-sm font-semibold text-[#143D2B] hover:bg-[#EFE9DA]"
        >
          Browse Catalogue
        </Link>
      </div>
    </div>
  );
}
