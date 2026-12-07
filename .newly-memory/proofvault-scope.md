---
name: proofvault-scope
description: ProofVault is local-first with no accounts; sample receipts seed once via the demoSeeded flag
metadata:
  type: project
---
ProofVault tracks return deadlines and warranties from receipts, stored only on the phone (no sign-in, no backend), as the user asked.
**Why:** the user's spec asked for local-first with no auth.
**How to apply:** keep data in the Zustand/MMKV store. Demo receipts are added once by the persist merge when `demoSeeded` is not set; don't reintroduce seeding in the initial state.
