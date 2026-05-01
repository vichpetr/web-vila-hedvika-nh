-- Migration to seed new settings for Vila Hedvika
-- This script adds default values for new settings if they don't already exist.

INSERT OR IGNORE INTO settings (key, value) VALUES ('bank_account', '123456789/0100');

INSERT OR IGNORE INTO settings (key, value) VALUES ('email_template', 'Dobrý den, {{firstName}},

děkujeme za Vaši rezervaci ve Vile Hedvika v termínu {{dateFrom}} - {{dateTo}}.
Vaše rezervace byla přijata a nyní čeká na zaplacení.

Platební údaje:
Částka: {{price}}
Číslo účtu: {{bankAccount}}
Variabilní symbol: {{variableSymbol}}

Těšíme se na Vás!
Tým Vila Hedvika');

INSERT OR IGNORE INTO settings (key, value) VALUES ('email_template_en', 'Hello {{firstName}},

thank you for your reservation at Vila Hedvika for the dates {{dateFrom}} - {{dateTo}}.
Your reservation has been received and is now awaiting payment.

Payment details:
Amount: {{price}}
Bank account: {{bankAccount}}
Variable symbol: {{variableSymbol}}

We look forward to seeing you!
Vila Hedvika Team');

INSERT OR IGNORE INTO settings (key, value) VALUES ('house_rules_cs', 'Příjezd: od 14:00 (nebo dle domluvy)
Odjezd: do 10:00 (nebo dle domluvy)
Klid v objektu: 22:00 - 06:00
Zákaz kouření v celém objektu
Domácí mazlíčci nejsou povoleni');

INSERT OR IGNORE INTO settings (key, value) VALUES ('house_rules_en', 'Check-in: from 2:00 PM (or by agreement)
Check-out: until 10:00 AM (or by agreement)
Quiet hours: 10:00 PM - 06:00 AM
No smoking in the entire building
Pets are not allowed');

INSERT OR IGNORE INTO settings (key, value) VALUES ('equipment_included_cs', 'Celý objekt pouze pro vás
Lůžkoviny a ručníky
Spotřeba vody a elektrické energie
Parkování u objektu
Závěrečný úklid');

INSERT OR IGNORE INTO settings (key, value) VALUES ('equipment_included_en', 'Entire property just for you
Bed linen and towels
Water and electricity consumption
Parking at the property
Final cleaning');
