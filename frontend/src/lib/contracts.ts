export interface Attribution {
  creator_label?: string;
  created_by?: string;
  updated_by?: string;
}

export interface Organization extends Attribution {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  contacts?: { id: string; name: string }[];
  deals?: { id: string; name: string }[];
}
export interface Contact extends Attribution {
  id: string;
  name: string;
  status: "lead" | "qualified" | "customer";
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: string | null;
  organization_name: string | null;
  created_at: string;
  updated_at: string;
  deals?: { id: string; name: string }[];
}
