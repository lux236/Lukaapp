-- LL 2026-12-31: the jar starts over. Only deposits and receipts dated from jars.start_on count towards its balance; older rows stay.
-- kasica_api (left, balances, 'start', earliest deposit and Spar date) and book_shop_receipt (older Spar receipt = 'old') read it; both were patched in place.
alter table jars add column if not exists start_on date not null default date '2026-12-01';
