import { useEffect, useState, useRef } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";

const navItems = [
  {
    label: "Pricing",
    to: "/pricing",
  },
  {
    label: "Resources",
    children: [
      { label: "How it works", to: "/#how-it-works" },
      { label: "About Us", to: "/about" },
      { label: "Blog", to: "/blog" },
      { label: "Guides", to: "/guides" },
      { label: "Help Center", to: "/help" },
    ],
  },
  {
    label: "Solutions",
    children: [
      { label: "AI Receptionist", to: "/ai-receptionist" },
      { label: "Workflow library", to: "/workflow-library" },
      { label: "Careers", to: "/careers" },
      { label: "Talk to our team", to: "/contact" },
    ],
  },
];

const Header = () => {
  const { isAuthenticated, isLoading, isAdmin, dashboardPath } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const navRef = useRef(null);
  const hoverTimeoutRef = useRef(null);


  // scroll-into-view handler
  const handleHashLink = (to) => {
    if (to.startsWith("/#")) {
      const id = to.slice(2);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        setActiveDropdown(null);
        return true;
      }
    }
    return false;
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMouseEnter = (label) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setActiveDropdown(label);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => setActiveDropdown(null), 150);
  };

  const toggleDesktopClick = (label) =>
    setActiveDropdown((prev) => (prev === label ? null : label));

  const toggleMobileAccordion = (label) =>
    setMobileExpanded((prev) => (prev === label ? null : label));

  const renderAuthActions = (mobile = false) => {
    if (isLoading) {
      return mobile ? null : (
        <span className="inline-block h-10 w-28 rounded-lg bg-black/5 animate-pulse" />
      );
    }

    if (isAuthenticated) {
      return (
        <Link
          to={dashboardPath}
          onClick={() => mobile && setMenuOpen(false)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow px-4 py-3 text-sm font-bold"
        >
          {isAdmin ? "Admin Dashboard" : "Dashboard"}
          <ArrowUpRight size={16} />
        </Link>
      );
    }

    return mobile ? (
      <>
        <Link
          to="/login"
          onClick={() => setMenuOpen(false)}
          className="text-center py-3 border border-navy rounded-lg font-medium text-sm"
        >
          Log in
        </Link>
        <Link
          to="/register"
          onClick={() => setMenuOpen(false)}
          className="inline-flex items-center justify-center gap-2 border border-yellow rounded-lg bg-yellow px-4 py-3 text-sm font-bold"
        >
          Get started
          <ArrowUpRight size={16} />
        </Link>
      </>
    ) : (
      <>
        <Link to="/login" className="text-sm text-ink font-medium">
          Log in
        </Link>
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-lg bg-yellow px-4 py-3 text-sm font-bold"
        >
          Get started
          <ArrowUpRight size={16} />
        </Link>
      </>
    );
  };

  return (
    <>
      <nav
        ref={navRef}
        className={`max-w-screen-2xl! lg:px-12 sm:px-8 px-4.5 mx-auto flex h-18 items-center justify-between bg-white z-50 border-b border-line ${
          menuOpen ? "fixed top-0 left-0 right-0" : "sticky top-0"
        }`}
      >
        <Link
          to="/"
          onClick={() => { scrollTo(0,0); }}
          aria-label="First Ring Support Logo"
          className="flex items-center gap-2 font-semibold text-navy"
        >
          <img
            src="/first-ring-logo.webp"
            alt=""
            className="h-10 w-10 rounded-lg"
          />
          <span className="font-display text-base font-bold tracking-tight">
            First Ring Support
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6 text-sm text-ink">
          {navItems.map((item) => {
            const hasChildren = item.children && item.children.length > 0;
            const isOpen = activeDropdown === item.label;

            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => hasChildren && handleMouseEnter(item.label)}
                onMouseLeave={() => hasChildren && handleMouseLeave()}
              >
                {hasChildren ? (
                  <button
                    onClick={() => toggleDesktopClick(item.label)}
                    className="flex items-center gap-0.75 py-2 hover:text-navy transition-colors"
                  >
                    {item.label}
                    <ChevronDown
                      size={12}
                      className={`text-muted transition-transform duration-200 mt-0.5 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                ) : item.to ? (
                  <Link
                    to={item.to}
                    className="flex items-center gap-1 py-2 hover:text-navy transition-colors"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    className="flex items-center gap-1 py-2 hover:text-navy transition-colors"
                  >
                    {item.label}
                  </a>
                )}

                {hasChildren && isOpen && (
                  <div
                    className="absolute left-0 top-full pt-3 w-56 z-50"
                    onMouseEnter={() => handleMouseEnter(item.label)}
                  >
                    <div className="bg-white rounded-2xl border border-line shadow-xl p-2 flex flex-col">
                      {item.children.map((child) =>
                        child.to ? (
                          <Link
                            key={child.label}
                            to={child.to}
                            onClick={(e) => {
                              if (handleHashLink(child.to)) e.preventDefault();
                              setActiveDropdown(null);
                            }}
                            className="px-4 py-2.5 text-sm hover:bg-navy/10 rounded-lg transition-colors"
                          >
                            {child.label}
                          </Link>
                        ) : (
                          <a
                            key={child.label}
                            href={child.href}
                            onClick={() => setActiveDropdown(null)}
                            className="px-4 py-2.5 text-sm hover:bg-navy/10 rounded-lg transition-colors"
                          >
                            {child.label}
                          </a>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-5">
          {renderAuthActions(false)}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden border-0 bg-transparent text-navy cursor-pointer"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="md:hidden w-full h-[calc(100vh-4.5rem)] flex flex-col gap-2 text-lg fixed z-40 top-18 left-0 bg-white overflow-y-auto container py-4">
          {navItems.map((item) => {
            const hasChildren = item.children && item.children.length > 0;
            const isExpanded = mobileExpanded === item.label;

            return (
              <div key={item.label} className="border-b border-gray-100 pb-2">
                {hasChildren ? (
                  <>
                    <button
                      onClick={() => toggleMobileAccordion(item.label)}
                      className="w-full flex items-center justify-between gap-2 py-2 text-left cursor-pointer"
                    >
                      {item.label}
                      <ChevronDown
                        size={16}
                        className={`text-muted transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="mt-2 ml-4 border-l border-line p-2 flex flex-col gap-1">
                        {item.children.map((child) =>
                          child.to ? (
                            <Link
                              key={child.label}
                              to={child.to}
                              // onClick={() => {
                              //   setMenuOpen(false);
                              //   setMobileExpanded(null);
                              // }}
                              onClick={(e) => {
                                if (handleHashLink(child.to)) e.preventDefault();
                                // setActiveDropdown(null);
                                setMenuOpen(false);
                                setMobileExpanded(null);
                              }}
                              className="px-4 py-2.5 text-base hover:bg-navy/10 rounded-lg"
                            >
                              {child.label}
                            </Link>
                          ) : (
                            <a
                              key={child.label}
                              href={child.href}
                              onClick={() => {
                                setMenuOpen(false);
                                setMobileExpanded(null);
                              }}
                              className="px-4 py-2.5 text-base hover:bg-navy/10 rounded-lg"
                            >
                              {child.label}
                            </a>
                          ),
                        )}
                      </div>
                    )}
                  </>
                ) : item.to ? (
                  <Link
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    {item.label}
                  </a>
                )}
              </div>
            );
          })}

          <div className="mt-4 flex flex-col gap-3">
            {renderAuthActions(true)}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;