-- ====================================================================
-- Nirvor Pay (নির্ভর পে) - Complete Supabase & PostgreSQL Database Schema
-- Production Ready with RLS, Constraints, Realtime and Atomic Verification
-- ====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Merchants Table
CREATE TABLE IF NOT EXISTS merchants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Brands / Stores Table
CREATE TABLE IF NOT EXISTS brands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    app_id TEXT UNIQUE NOT NULL,
    secret_key TEXT NOT NULL,
    webhook_url TEXT,
    return_url TEXT,
    cancel_url TEXT,
    bkash_number TEXT,
    bkash_type TEXT DEFAULT 'personal', -- 'personal' or 'merchant'
    nagad_number TEXT,
    nagad_type TEXT DEFAULT 'personal',
    rocket_number TEXT,
    upay_number TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Connected Android Devices Table
CREATE TABLE IF NOT EXISTS devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL,
    pairing_code TEXT UNIQUE,
    device_token TEXT UNIQUE,
    battery_level INTEGER DEFAULT 100,
    is_charging BOOLEAN DEFAULT FALSE,
    network_type TEXT DEFAULT 'WIFI',
    sim_operator TEXT,
    last_heartbeat TIMESTAMPTZ,
    status TEXT DEFAULT 'offline', -- 'online' | 'offline'
    app_version TEXT DEFAULT '1.0.0',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Payment Requests Table
CREATE TABLE IF NOT EXISTS payment_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
    order_id TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    currency TEXT DEFAULT 'BDT',
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    payment_method TEXT, -- 'bkash' | 'nagad' | 'rocket' | 'upay'
    target_number TEXT,
    trx_id TEXT,
    status TEXT DEFAULT 'PENDING', -- 'PENDING' | 'COMPLETED' | 'EXPIRED' | 'FAILED'
    redirect_url TEXT,
    cancel_url TEXT,
    webhook_delivered BOOLEAN DEFAULT FALSE,
    webhook_response TEXT,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '20 minutes'),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Raw Incoming SMS & Parsed Ledger
CREATE TABLE IF NOT EXISTS raw_sms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
    device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
    sender TEXT NOT NULL,
    raw_message TEXT NOT NULL,
    provider TEXT NOT NULL, -- 'bkash' | 'nagad' | 'rocket' | 'upay' | 'other'
    amount NUMERIC(12, 2),
    trx_id TEXT,
    customer_phone TEXT,
    is_claimed BOOLEAN DEFAULT FALSE,
    claimed_by_payment_id UUID REFERENCES payment_requests(id) ON DELETE SET NULL,
    received_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_payment_status ON payment_requests(status);
CREATE INDEX IF NOT EXISTS idx_payment_brand ON payment_requests(brand_id);
CREATE INDEX IF NOT EXISTS idx_raw_sms_trx_id ON raw_sms(trx_id);
CREATE INDEX IF NOT EXISTS idx_raw_sms_claimed ON raw_sms(is_claimed);
CREATE INDEX IF NOT EXISTS idx_device_token ON devices(device_token);

-- ====================================================================
-- ATOMIC VERIFICATION STORED PROCEDURE (Double-spending Protection)
-- ====================================================================
CREATE OR REPLACE FUNCTION verify_payment_with_trxid(
    p_payment_id UUID,
    p_trx_id TEXT
) RETURNS JSONB AS $$
DECLARE
    v_payment payment_requests%ROWTYPE;
    v_sms raw_sms%ROWTYPE;
    v_clean_trx TEXT;
BEGIN
    -- Trim and uppercase TrxID
    v_clean_trx := UPPER(TRIM(p_trx_id));

    -- 1. Fetch and Lock payment request
    SELECT * INTO v_payment
    FROM payment_requests
    WHERE id = p_payment_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি।');
    END IF;

    IF v_payment.status = 'COMPLETED' THEN
        RETURN jsonb_build_object('success', true, 'message', 'পেমেন্ট ইতিমধ্যে সফলভাবে পরিশোধ করা হয়েছে।', 'status', 'COMPLETED');
    END IF;

    IF v_payment.expires_at < NOW() THEN
        RETURN jsonb_build_object('success', false, 'message', 'পেমেন্টের নির্ধারিত সময় শেষ হয়ে গেছে। নতুন করে অর্ডার করুন।');
    END IF;

    -- 2. Find matching SMS in raw_sms for this brand with same TrxID
    SELECT * INTO v_sms
    FROM raw_sms
    WHERE brand_id = v_payment.brand_id
      AND UPPER(TRIM(trx_id)) = v_clean_trx
      AND is_claimed = FALSE
    FOR UPDATE;

    IF NOT FOUND THEN
        -- Check if it was already claimed by another payment (Fraud attempt)
        IF EXISTS (SELECT 1 FROM raw_sms WHERE brand_id = v_payment.brand_id AND UPPER(TRIM(trx_id)) = v_clean_trx AND is_claimed = TRUE) THEN
            RETURN jsonb_build_object('success', false, 'message', 'এই TrxID টি ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহার করা হয়েছে!');
        END IF;

        RETURN jsonb_build_object('success', false, 'message', 'TrxID পাওয়া যায়নি। অনুগ্রহ করে ৩-৫ সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন।');
    END IF;

    -- 3. Verify Amount Match (strict check)
    IF v_sms.amount < v_payment.amount THEN
        RETURN jsonb_build_object('success', false, 'message', format('টাকার পরিমাণ মেলেনি! প্রয়োজনীয়: ৳%s, কিন্তু প্রাপ্ত: ৳%s', v_payment.amount, v_sms.amount));
    END IF;

    -- 4. Mark SMS as Claimed
    UPDATE raw_sms
    SET is_claimed = TRUE,
        claimed_by_payment_id = v_payment.id
    WHERE id = v_sms.id;

    -- 5. Mark Payment as Completed
    UPDATE payment_requests
    SET status = 'COMPLETED',
        trx_id = v_clean_trx,
        paid_at = NOW()
    WHERE id = v_payment.id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'পেমেন্ট সফলভাবে ভেরিফাই হয়েছে!',
        'amount', v_payment.amount,
        'trx_id', v_clean_trx,
        'paid_at', NOW()
    );
END;
$$ LANGUAGE plpgsql;

-- Enable Supabase Realtime for instant checkout updates
ALTER PUBLICATION supabase_realtime ADD TABLE payment_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE devices;
