-- Adds pickup_address column to seller_applications if not existing
ALTER TABLE public.seller_applications ADD COLUMN IF NOT EXISTS pickup_address text;
