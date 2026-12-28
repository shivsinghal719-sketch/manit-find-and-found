# Graph Report - manit-find-and-found  (2026-12-29)

## Corpus Check
- Corpus is ~14,598 words - fits in a single context window. You may not need a graph.

## Summary
- 185 nodes · 377 edges · 13 communities (8 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.62)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Dependencies & Package Config
- App State & CRUD Workflows
- UI Shell, Motion & Radar Map
- Item Cards & Verification Overlay
- TypeScript App Config
- TypeScript Node Config
- Supabase Schema & Safety Docs
- Student Auth & Supabase Client
- TypeScript Root References

## God Nodes (most connected - your core abstractions)
1. `App()` - 27 edges
2. `LostFoundItem` - 17 edges
3. `compilerOptions` - 17 edges
4. `react` - 15 edges
5. `framer-motion` - 14 edges
6. `lucide-react` - 13 edges
7. `CampusUser` - 12 edges
8. `compilerOptions` - 12 edges
9. `pushToast()` - 9 edges
10. `ClaimRequest` - 8 edges

## Surprising Connections (you probably didn't know these)
- `public.items (table)` --implements--> `PII Masking & Auto-Blur Safety`  [INFERRED]
  supabase/schema.sql → README.md
- `public.claims (table)` --implements--> `6-Digit OTP Desk Handover`  [INFERRED]
  supabase/schema.sql → README.md
- `AuthModalProps` --references--> `CampusUser`  [EXTRACTED]
  src/components/AuthModal.tsx → src/types.ts
- `SearchPaletteProps` --references--> `LostFoundItem`  [EXTRACTED]
  src/components/SearchPalette.tsx → src/types.ts
- `DbItemRow` --references--> `LostFoundItem`  [EXTRACTED]
  src/lib/backend.ts → src/types.ts

## Import Cycles
- None detected.

## Communities (13 total, 5 thin omitted)

### Community 0 - "Dependencies & Package Config"
Cohesion: 0.07
Nodes (33): dependencies, framer-motion@^11.15.0, lucide-react@^0.469.0, react@^18.3.1, react-dom@^18.3.1, @supabase/supabase-js@^2.121.0, devDependencies, autoprefixer@^10.4.20 (+25 more)

### Community 1 - "App State & CRUD Workflows"
Cohesion: 0.10
Nodes (29): App(), handleApproveClaim(), handleCreateItem(), handleDeleteItem(), handleFlagItem(), handleMarkReturned(), handleRejectClaim(), handleSubmitClaim() (+21 more)

### Community 2 - "UI Shell, Motion & Radar Map"
Cohesion: 0.17
Nodes (23): framer-motion, lucide-react, react, CampusRadarMapProps, HeroSection(), HeroSectionProps, AnimatedCounter(), BlurReveal() (+15 more)

### Community 3 - "Item Cards & Verification Overlay"
Cohesion: 0.18
Nodes (13): ItemCard, ItemCardProps, FLAG_REASONS, ItemDetailOverlay(), ItemDetailOverlayProps, SpotlightCard(), MyHubDrawerProps, formatRelativeTime() (+5 more)

### Community 4 - "TypeScript App Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 5 - "TypeScript Node Config"
Cohesion: 0.14
Nodes (13): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+5 more)

### Community 6 - "Supabase Schema & Safety Docs"
Cohesion: 0.24
Nodes (9): 6-Digit OTP Desk Handover, PII Masking & Auto-Blur Safety, public.bookmarks (table), public.claims (table), increment_item_flag() RPC, is_manit_student() RLS guard, item-photos Storage Bucket, public.items (table) (+1 more)

### Community 7 - "Student Auth & Supabase Client"
Cohesion: 0.24
Nodes (6): AuthModal(), AuthModalProps, isSupabaseConfigured, supabase, supabaseAnonKey, supabaseUrl

## Knowledge Gaps
- **4 isolated node(s):** `public.reports (table)`, `public.bookmarks (table)`, `increment_item_flag() RPC`, `item-photos Storage Bucket`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 63 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App State & CRUD Workflows` to `Dependencies & Package Config`, `UI Shell, Motion & Radar Map`, `Item Cards & Verification Overlay`, `Student Auth & Supabase Client`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **What connects `public.reports (table)`, `public.bookmarks (table)`, `increment_item_flag() RPC` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Dependencies & Package Config` be split into smaller, more focused modules?**
  _Cohesion score 0.07057057057057058 - nodes in this community are weakly interconnected._
- **Why does `react` connect `UI Shell, Motion & Radar Map` to `Dependencies & Package Config`, `Item Cards & Verification Overlay`, `Student Auth & Supabase Client`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `App State & CRUD Workflows` be split into smaller, more focused modules?**
  _Cohesion score 0.0957983193277311 - nodes in this community are weakly interconnected._
- **Why does `framer-motion` connect `UI Shell, Motion & Radar Map` to `Dependencies & Package Config`, `Item Cards & Verification Overlay`, `Student Auth & Supabase Client`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `TypeScript App Config` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._