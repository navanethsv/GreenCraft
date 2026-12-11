import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, Sparkles, Package, LayoutDashboard, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#143D2B] text-[#FAF8F3]'
        : 'text-[#143D2B]/80 hover:text-[#143D2B] hover:bg-[#EFE9DA]'
    }`;

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#143D2B]/10 bg-[#FAF8F3]/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#143D2B] flex items-center justify-center text-[#C89B3C] shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-[#143D2B]">GreenCraft</span>
            <span className="hidden sm:inline-block ml-1.5 text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C89B3C]/20 text-[#143D2B]">
              B2B Gifting
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/products" className={linkClass}>
            Catalogue
          </NavLink>
          <NavLink to="/ai-assistant" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#C89B3C]" />
              AI Assistant
            </span>
          </NavLink>
          <NavLink to="/builder" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              Hamper Builder
            </span>
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </span>
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#C89B3C]" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-[#143D2B]">{user.name}</p>
                <p className="text-[11px] text-[#143D2B]/60">
                  {user.companyName || (isAdmin ? 'Administrator' : 'Corporate Buyer')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#143D2B]/20 text-sm font-medium text-[#143D2B] hover:bg-[#EFE9DA]"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#143D2B] hover:bg-[#EFE9DA]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#143D2B] text-[#FAF8F3] hover:bg-[#1F573E] shadow-sm"
              >
                Register Company
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-[#143D2B] hover:bg-[#EFE9DA]"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#143D2B]/10 bg-[#FAF8F3] px-4 py-3 space-y-1">
          <NavLink to="/products" className={linkClass} onClick={() => setMenuOpen(false)}>
            Catalogue
          </NavLink>
          <NavLink to="/ai-assistant" className={linkClass} onClick={() => setMenuOpen(false)}>
            AI Assistant
          </NavLink>
          <NavLink to="/builder" className={linkClass} onClick={() => setMenuOpen(false)}>
            Hamper Builder
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
              Admin
            </NavLink>
          )}
          <div className="pt-2 border-t border-[#143D2B]/10 flex flex-col gap-2">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Logout ({user.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-[#143D2B] hover:bg-[#EFE9DA]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold bg-[#143D2B] text-[#FAF8F3] text-center"
                >
                  Register Company
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
