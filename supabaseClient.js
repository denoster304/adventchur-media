import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://blywaezitcfvxaxzckcu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KcaBYMuFz0THTB16J7HiWg_hm6Ryvod";

export const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);