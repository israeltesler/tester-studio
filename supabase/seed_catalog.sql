-- Catalog seed (idempotent). Run after migration.

insert into public.cues (slug, name_en, name_he, price, aim_line_multiplier, power_max_multiplier, spin_multiplier, cosmetic_only, sort_order) values
  ('starter-gild', 'Starter Gild', 'זהב התחלתי', 0, 1.00, 1.00, 1.00, false, 0),
  ('desert-mirage', 'Desert Mirage', 'מיראז'' המדבר', 400, 1.08, 1.02, 1.00, false, 1),
  ('midnight-gild', 'Midnight Gild', 'זהב חצות', 650, 1.12, 1.04, 1.05, false, 2),
  ('cedar-strike', 'Cedar Strike', 'מכת ארז', 520, 1.06, 1.08, 1.00, false, 3),
  ('nova-pulse', 'Nova Pulse', 'דופק נובה', 900, 1.18, 1.06, 1.08, false, 4),
  ('velvet-rail', 'Velvet Rail', 'מסילת קטיפה', 350, 1.04, 1.00, 1.12, false, 5),
  ('harbor-slate', 'Harbor Slate', 'צפחת הנמל', 280, 1.00, 1.03, 1.00, true, 6),
  ('sunthread', 'Sunthread', 'חוט שמש', 750, 1.14, 1.05, 1.06, false, 7),
  ('iron-bloom', 'Iron Bloom', 'פריחת ברזל', 1100, 1.20, 1.10, 1.04, false, 8),
  ('royal-breaker', 'Royal Breaker', 'שובר מלכותי', 1500, 1.22, 1.12, 1.10, false, 9)
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_he = excluded.name_he,
  price = excluded.price,
  aim_line_multiplier = excluded.aim_line_multiplier,
  power_max_multiplier = excluded.power_max_multiplier,
  spin_multiplier = excluded.spin_multiplier,
  cosmetic_only = excluded.cosmetic_only,
  sort_order = excluded.sort_order;

insert into public.table_skins (slug, name_en, name_he, price, felt_color, rail_accent, sort_order) values
  ('classic-emerald', 'Classic Emerald', 'אזמרגד קלאסי', 0, '0x0b493e', '0xcaa94e', 0),
  ('obsidian-night', 'Obsidian Night', 'לילה אובסידיאן', 450, '0x1a2433', '0x8b9cb3', 1),
  ('copper-lounge', 'Copper Lounge', 'סלון נחושת', 380, '0x4a2e24', '0xd4874a', 2),
  ('sapphire-arcade', 'Sapphire Arcade', 'ארקייד ספיר', 520, '0x123a6b', '0x5eb4ff', 3),
  ('sandstone-parlor', 'Sandstone Parlor', 'סלון אבן חול', 300, '0x5c4a32', '0xe8c88a', 4)
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_he = excluded.name_he,
  price = excluded.price,
  felt_color = excluded.felt_color,
  rail_accent = excluded.rail_accent,
  sort_order = excluded.sort_order;