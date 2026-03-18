// supabase.js
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/supabase.min.js";

const supabaseUrl = "https://ypicglnhcyxygijrwwgo.supabase.co";
const supabaseKey = "sb_publishable_mZt2J9KBIsjBXKjzNo3Jog_RSQK7S4R";

export const supabase = createClient(supabaseUrl, supabaseKey);
