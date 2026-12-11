import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
    phone: '',
    gstin: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      toast.success(`Welcome, ${user.name}! Your buyer account is ready.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#143D2B]/10 shadow-sm p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#143D2B] text-[#C89B3C] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#143D2B]">Register Corporate Account</h1>
            <p className="text-xs text-[#143D2B]/65">
              Create a B2B buyer account to save hampers, generate GST quotes & place bulk orders
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#143D2B] mb-1">Full Name *</label>
            <input
              type="text"
              name="name"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Priya Sharma"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#143D2B] mb-1">Work Email *</label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="priya@acmecorp.in"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#143D2B] mb-1">Company Name</label>
            <input
              type="text"
              name="companyName"
              value={form.companyName}
              onChange={handleChange}
              placeholder="Acme Technologies Pvt Ltd"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#143D2B] mb-1">Phone</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#143D2B] mb-1">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              name="gstin"
              value={form.gstin}
              onChange={handleChange}
              placeholder="27AABCU9603R1ZM"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#143D2B] mb-1">Password *</label>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E] disabled:opacity-60 transition"
            >
              {submitting ? 'Creating Account...' : 'Create Corporate Account'}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-[#143D2B]/70">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#143D2B] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
