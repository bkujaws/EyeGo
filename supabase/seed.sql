-- Eye GO Seed Data
-- Run AFTER schema.sql in Supabase SQL Editor
-- NOTE: You must first create real users via the signup flow.
-- This seed data creates sample shifts, reviews, etc. for demo purposes.
-- Replace the UUIDs below with actual user IDs after signing up test accounts.

-- ============================================
-- INSTRUCTIONS FOR DEMO SETUP:
-- ============================================
-- 1. Run schema.sql first in Supabase SQL Editor
-- 2. Sign up a clinic account via /signup/clinic (e.g., clinic@demo.com)
-- 3. Sign up an OD account via /signup/od (e.g., od@demo.com)
-- 4. Get their user IDs from the profiles table
-- 5. Replace the placeholder UUIDs below with real ones
-- 6. Run this seed SQL

-- After signing up, you can use these queries to find your user IDs:
-- SELECT id, full_name, role FROM profiles;
-- SELECT id, name FROM clinics;
-- SELECT id, user_id FROM od_profiles;

-- ============================================
-- SAMPLE DATA (run after creating test accounts)
-- ============================================

-- To quickly populate demo data after creating accounts, run:
--
-- -- Get your IDs
-- \set clinic_owner_id (SELECT id FROM profiles WHERE role = 'clinic_admin' LIMIT 1)
-- \set clinic_id (SELECT id FROM clinics LIMIT 1)
-- \set od_user_id (SELECT id FROM profiles WHERE role = 'od' LIMIT 1)
--
-- Then insert sample shifts:

-- INSERT INTO shifts (clinic_id, date, start_time, end_time, offered_rate, status, notes)
-- SELECT
--   c.id,
--   CURRENT_DATE + (n || ' days')::interval,
--   '09:00'::time,
--   '13:00'::time,
--   75.00,
--   'open',
--   'Morning shift - general eye exams'
-- FROM clinics c, generate_series(1, 5) n;

-- INSERT INTO shifts (clinic_id, date, start_time, end_time, offered_rate, status, notes)
-- SELECT
--   c.id,
--   CURRENT_DATE + (n || ' days')::interval,
--   '13:00'::time,
--   '17:00'::time,
--   80.00,
--   'open',
--   'Afternoon shift - contact lens fittings'
-- FROM clinics c, generate_series(2, 6) n;

-- QUICK DEMO SETUP FUNCTION
-- Run this after creating at least 1 clinic and 1 OD account

create or replace function seed_demo_data()
returns void as $$
declare
  v_clinic_id uuid;
  v_clinic_owner_id uuid;
  v_od_user_id uuid;
  v_shift_id uuid;
begin
  -- Get first clinic
  select id, owner_id into v_clinic_id, v_clinic_owner_id
  from clinics limit 1;

  -- Get first OD
  select user_id into v_od_user_id
  from od_profiles limit 1;

  if v_clinic_id is null or v_od_user_id is null then
    raise exception 'Please create at least one clinic and one OD account first';
  end if;

  -- Create 10 open shifts over the next 2 weeks
  for i in 1..10 loop
    insert into shifts (clinic_id, date, start_time, end_time, offered_rate, status, notes)
    values (
      v_clinic_id,
      current_date + (i || ' days')::interval,
      case when i % 2 = 0 then '09:00'::time else '13:00'::time end,
      case when i % 2 = 0 then '13:00'::time else '17:00'::time end,
      70 + (i * 5),
      'open',
      case
        when i % 3 = 0 then 'General eye exams - routine checkups'
        when i % 3 = 1 then 'Contact lens fittings and follow-ups'
        else 'Comprehensive eye health evaluations'
      end
    );
  end loop;

  -- Create 3 completed shifts with the OD assigned
  for i in 1..3 loop
    insert into shifts (clinic_id, date, start_time, end_time, offered_rate, status, assigned_od_id, notes)
    values (
      v_clinic_id,
      current_date - (i || ' days')::interval,
      '09:00'::time,
      '13:00'::time,
      75.00,
      'completed',
      v_od_user_id,
      'Completed shift - general eye exams'
    )
    returning id into v_shift_id;

    -- Add a review for completed shifts
    insert into reviews (shift_id, reviewer_id, reviewee_id, rating, comment)
    values (
      v_shift_id,
      v_clinic_owner_id,
      v_od_user_id,
      4 + (i % 2),
      case
        when i = 1 then 'Excellent work, very professional and thorough with patients.'
        when i = 2 then 'Great communication skills, patients loved the experience.'
        else 'Reliable and knowledgeable. Would definitely book again.'
      end
    );
  end loop;

  -- Add OD as preferred
  insert into preferred_ods (clinic_id, od_id)
  values (v_clinic_id, v_od_user_id)
  on conflict do nothing;

  -- Create some notifications
  insert into notifications (user_id, title, message, type, link) values
  (v_od_user_id, 'New Preferred Shift Available', 'A clinic you''re preferred at has posted a new shift for tomorrow.', 'shift_available', '/od/shifts'),
  (v_od_user_id, 'Welcome to Eye GO!', 'Start browsing available shifts to find your first remote assignment.', 'shift_available', '/od/shifts'),
  (v_clinic_owner_id, 'Welcome to Eye GO!', 'Post your first shift to start connecting with remote optometrists.', 'shift_available', '/clinic/shifts');

  raise notice 'Demo data seeded successfully!';
end;
$$ language plpgsql;

-- To run: SELECT seed_demo_data();
