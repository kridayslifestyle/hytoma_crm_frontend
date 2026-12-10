import { useEffect, useState } from "react";
import { getSalesPersons, getPublicSalesPersons } from "../services/api";

/**
 * Current sales team names, loaded from the Sales Team page's data.
 *
 *   useSalesPersons()                                   -> logged-in pages
 *   useSalesPersons({ publicList: true })               -> public forms (no login)
 *   useSalesPersons({ publicList: true, purpose: "site_visit" })
 *                                                       -> only people who take site visits
 *
 * Returns an array of names (empty until loaded / on error).
 */
export default function useSalesPersons({ publicList = false, purpose = "all" } = {}) {
  const [names, setNames] = useState([]);

  useEffect(() => {
    let alive = true;
    const load = publicList ? getPublicSalesPersons(purpose) : getSalesPersons();
    load
      .then((list) => {
        if (alive && Array.isArray(list)) setNames(list.map((p) => p.name));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [publicList, purpose]);

  return names;
}