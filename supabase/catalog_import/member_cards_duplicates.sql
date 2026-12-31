-- Dubbletter: hur många exemplar av ett kort man BEHÅLLER (keep_quantity).
-- Dubbletter = quantity - keep_quantity. Bara dubbletter kan säljas/bytas
-- och räknas i matchningar. Standard = 1 (man behåller ett exemplar).
--
-- Kort som redan är markerade Sälja/Byta får keep_quantity = 0, så deras
-- enda exemplar räknas som dubblett och fortsätter matcha precis som förut.

alter table member_cards
  add column if not exists keep_quantity integer not null default 1;

alter table member_cards
  drop constraint if exists member_cards_keep_quantity_check;
alter table member_cards
  add constraint member_cards_keep_quantity_check check (keep_quantity >= 0);

update member_cards
set keep_quantity = 0
where status = 'have'
  and (sellable or tradeable)
  and keep_quantity = 1;
