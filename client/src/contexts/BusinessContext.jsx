import { useEffect, useMemo, useState } from "react";

import { BusinessContext } from "./businessContext.js";
import { businessService } from "../services/businessService.js";

export function BusinessProvider({ children }) {
  const [businesses, setBusinesses] = useState([]);
  const [activeBusiness, setActiveBusiness] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await businessService.list();
        if (!active) return;
        setBusinesses(data.businesses);

        if (data.activeBusinessId) {
          await loadCurrent();
        } else if (data.businesses.length > 0) {
          await businessService.select(data.businesses[0]._id);
          await loadCurrent();
        }
      } catch {
        if (active) setError("Unable to load your business workspaces.");
      } finally {
        if (active) setLoading(false);
      }
    }

    async function loadCurrent() {
      const current = await businessService.current();
      if (!active) return;
      setActiveBusiness(current.business);
      setMembership(current.membership);
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      activeBusiness,
      businesses,
      error,
      loading,
      membership,
      async create(input) {
        const data = await businessService.create(input);
        setActiveBusiness(data.business);
        setMembership({ role: "business_owner", status: "active" });
        setBusinesses((current) => [
          ...current,
          {
            ...data.business,
            membership: { role: "business_owner", status: "active" },
          },
        ]);
        setError("");
        return data.business;
      },
      async select(businessId) {
        await businessService.select(businessId);
        const current = await businessService.current();
        setActiveBusiness(current.business);
        setMembership(current.membership);
        setError("");
      },
      async refresh() {
        const current = await businessService.current();
        setActiveBusiness(current.business);
        setMembership(current.membership);
      },
    }),
    [activeBusiness, businesses, error, loading, membership],
  );

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
}
