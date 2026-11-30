BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$
BEGIN
  IF to_regprocedure('public.create_discord_invoice(uuid,text,text,text,jsonb,numeric,text,text,text,text,numeric,text,text)') IS NULL THEN
    RAISE EXCEPTION 'Apply the existing Discord invoice migrations first';
  END IF;
END;
$$;

CREATE TABLE public.panel_cs_accounts (
  username text PRIMARY KEY CHECK (username ~ '^[a-z0-9][a-z0-9:_-]{0,63}$'),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 100),
  discord_user_id text NOT NULL UNIQUE CHECK (discord_user_id ~ '^[0-9]{17,20}$'),
  password_hash text NOT NULL CHECK (password_hash ~ '^scrypt-v1:[0-9a-f]{32}:[0-9a-f]{64}$')
);
CREATE TABLE public.panel_cs_login_limits (
  bucket text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL
);
CREATE INDEX panel_cs_login_limits_window_idx ON public.panel_cs_login_limits(window_start);
ALTER TABLE public.panel_cs_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panel_cs_login_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.panel_cs_accounts, public.panel_cs_login_limits
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON public.panel_cs_accounts TO service_role;

CREATE FUNCTION public.claim_panel_cs_login(p_network_key text, p_username text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  current_window timestamptz := date_bin('15 minutes',now(),'2000-01-01 UTC'::timestamptz);
  attempt_count integer;
BEGIN
  IF p_network_key IS NULL OR p_network_key !~ '^[0-9a-f]{64}$' THEN
    RETURN false;
  END IF;

  DELETE FROM panel_cs_login_limits WHERE window_start < current_window - interval '1 hour';
  INSERT INTO panel_cs_login_limits AS limits (bucket, window_start, attempts)
  VALUES ('ip:' || p_network_key, current_window, 1)
  ON CONFLICT (bucket) DO UPDATE
    SET attempts = CASE WHEN limits.window_start = current_window THEN least(limits.attempts + 1, 21) ELSE 1 END,
        window_start = current_window
  RETURNING attempts INTO attempt_count;
  IF attempt_count > 20 THEN RETURN false; END IF;

  IF NOT EXISTS (SELECT 1 FROM panel_cs_accounts WHERE username = p_username) THEN
    RETURN true;
  END IF;
  INSERT INTO panel_cs_login_limits AS limits (bucket, window_start, attempts)
  VALUES ('cs:' || p_username, current_window, 1)
  ON CONFLICT (bucket) DO UPDATE
    SET attempts = CASE WHEN limits.window_start = current_window THEN least(limits.attempts + 1, 11) ELSE 1 END,
        window_start = current_window
  RETURNING attempts INTO attempt_count;
  RETURN attempt_count <= 10;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_panel_cs_login(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_panel_cs_login(text,text) TO service_role;

-- Leave historical rows unassigned. These defaults apply to future inserts,
-- including storefront checkout, without changing its request payload.
ALTER TABLE public.orders
  ADD COLUMN pic_discord_user_id text,
  ADD COLUMN pic_name text,
  ADD CONSTRAINT orders_pic_discord_id_check CHECK (pic_discord_user_id ~ '^[0-9]{17,20}$') NOT VALID;
ALTER TABLE public.orders
  ALTER COLUMN pic_discord_user_id SET DEFAULT '710684365994065991',
  ALTER COLUMN pic_name SET DEFAULT 'Owner';

-- Storefront roles can keep their usual order permissions, but only the
-- trusted server and database routines can assign a sales PIC.
CREATE FUNCTION public.protect_order_pic()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.pic_discord_user_id := '710684365994065991';
      NEW.pic_name := 'Owner';
    ELSE
      NEW.pic_discord_user_id := OLD.pic_discord_user_id;
      NEW.pic_name := OLD.pic_name;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_order_pic
  BEFORE INSERT OR UPDATE OF pic_discord_user_id, pic_name ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.protect_order_pic();

-- Reuse the installed invoice logic. The order, inventory changes and PIC
-- commit together. Concurrent retries cannot change an existing invoice's PIC.
CREATE FUNCTION public.create_discord_invoice_with_pic(
  p_discord_user_id text,
  p_lead_id uuid,
  p_shipping_address text,
  p_shipping_regional text,
  p_shipping_zip text,
  p_items jsonb,
  p_discount_amount numeric,
  p_payment_type text,
  p_note text,
  p_discord_message_id text,
  p_order_source text DEFAULT 'manual_whatsapp',
  p_marketplace_fee numeric DEFAULT 0,
  p_marketplace_order_no text DEFAULT NULL,
  p_buyer_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  invoice jsonb;
  pic_id text;
  pic_label text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_discord_message_id, 3026));
  invoice := public.create_discord_invoice(
    p_lead_id,p_shipping_address,p_shipping_regional,p_shipping_zip,p_items,
    p_discount_amount,p_payment_type,p_note,p_discord_message_id,p_order_source,
    p_marketplace_fee,p_marketplace_order_no,p_buyer_name
  );
  IF invoice->>'duplicate' = 'false' THEN
    SELECT discord_user_id, display_name INTO pic_id, pic_label
    FROM public.panel_cs_accounts WHERE discord_user_id = p_discord_user_id;
    IF FOUND THEN
      UPDATE public.orders SET pic_discord_user_id = pic_id, pic_name = pic_label
      WHERE id = (invoice->>'order_id')::uuid;
    END IF;
  END IF;
  RETURN invoice;
END;
$$;
REVOKE ALL ON FUNCTION public.create_discord_invoice_with_pic(text,uuid,text,text,text,jsonb,numeric,text,text,text,text,numeric,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_discord_invoice_with_pic(text,uuid,text,text,text,jsonb,numeric,text,text,text,text,numeric,text,text) TO service_role;
COMMIT;

-- To roll back the application, deploy its previous version. The additive
-- columns and tables can remain so recorded attribution and accounts are kept.
