import type { Dispatch, SetStateAction } from "react";
export interface Festival {
  request?: import("./northbank-data").Request;
  approved: boolean;
  confirmed: boolean;
  terms: boolean;
  expired: boolean;
  scenario: "Existing" | "Move only" | "New terms" | "Late receipt";
  outage: boolean;
  substitute: boolean;
}
export const initialFestival: Festival = {approved:false, confirmed:false, terms:false, expired:false, scenario:"Move only",outage:true,substitute:false};
export interface NorthbankProps {
  guard?: (handler: ((resume: () => void) => void) | null) => void;
  page: string;
  go: (page: string) => void;
  festival: Festival;
  setFestival: Dispatch<SetStateAction<Festival>>;
  withdrawAccess: () => void;
  reset: () => void;
  back: () => void;
}
