ALTER TABLE public.subscription_milk
    ADD COLUMN IF NOT EXISTS subscription_status varchar(20) NOT NULL DEFAULT 'ACTIVE';
