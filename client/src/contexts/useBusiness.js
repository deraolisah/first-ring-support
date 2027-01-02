import { useContext } from "react";

import { BusinessContext } from "./businessContext.js";

export function useBusiness() {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error("useBusiness must be used within BusinessProvider");
  }
  return context;
}
