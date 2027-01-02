import { Link, Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="min-h-screen">
      {/* <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" aria-label="First Ring Support home" className="flex items-center gap-2 font-semibold text-navy">
          <img src="/first-ring-logo.webp" alt="" className="h-10 w-10 rounded-lg" />
          <span className="font-display text-base font-bold tracking-tight">
            First Ring Support
          </span>
        </Link>
          <Link className="text-sm font-semibold text-navy" to="/">
            Back to home
          </Link>
        </div>
      </header> */}
      
      <Outlet />
    </div>
  );
}
