-- Check-in / check-out are now shown from the checkin_time / checkout_time settings,
-- so drop those lines from the house-rules free text — but only when it still matches
-- the originally seeded text (never overwrite an admin's custom rules).

UPDATE settings SET value = 'Klid v objektu: 22:00 - 06:00
Zákaz kouření v celém objektu
Domácí mazlíčci nejsou povoleni'
WHERE key = 'house_rules_cs' AND value = 'Příjezd: od 14:00 (nebo dle domluvy)
Odjezd: do 10:00 (nebo dle domluvy)
Klid v objektu: 22:00 - 06:00
Zákaz kouření v celém objektu
Domácí mazlíčci nejsou povoleni';

UPDATE settings SET value = 'Quiet hours: 10:00 PM - 06:00 AM
No smoking in the entire building
Pets are not allowed'
WHERE key = 'house_rules_en' AND value = 'Check-in: from 2:00 PM (or by agreement)
Check-out: until 10:00 AM (or by agreement)
Quiet hours: 10:00 PM - 06:00 AM
No smoking in the entire building
Pets are not allowed';
