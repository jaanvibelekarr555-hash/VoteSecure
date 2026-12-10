
import { createClient } from
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Supabase project credentials
const SUPABASE_URL = 'https://wpiwfvkzqnxedtmslkac.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ajXMbgdB2bjwaPwR5Q6thw_HW9oBngH';

// Initialize Supabase
export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
