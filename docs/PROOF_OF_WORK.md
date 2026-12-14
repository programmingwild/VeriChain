# Proof of Work — VeriChain

This document records **verifiable evidence** of the work in this repository. Every
claim below can be checked from a public URL or a local command. Nothing in this
file is fabricated.

---

## 1. Public, checkable sources

| Evidence | Link / command |
|---|---|
| Source code | https://github.com/programmingwild/VeriChain |
| Commit history | https://github.com/programmingwild/VeriChain/commits/main |
| Live deployment | https://verichain-phi.vercel.app |
| UI + hardening commit | https://github.com/programmingwild/VeriChain/commit/36542b1 |
| Final commits | `16fc325`, `ed6e042`, `a2fab4f`, `6a448e1` |

The GitHub commit history is the primary proof of authorship: it shows the work
in chronological order with diffs, not just a final screenshot.

---

## 2. What was actually built

- **Smart contracts (Solidity 0.8.20 / OpenZeppelin 5):** soulbound, non-transferable
  credential NFTs; institution authorization; revocation; on-chain verification.
- **Frontend:** Next.js 14 (Pages Router), React 18, Tailwind CSS, editorial design
  system, wallet auth with chain-derived roles, dashboards, verification desk,
  QR certificates and PDF export.
- **APIs:** Next.js API routes with single-use HMAC nonces, signed IPFS uploads,
  rate limiting, input validation, and QR generation.
- **Storage:** IPFS via Pinata (server-only credentials), with explicit failure
  behaviour instead of fabricated metadata.
- **Encryption:** Inco FHE integration, with an honest local simulation mode.
- **Extra on-chain features:** live activity feed built from indexed contract
  events, batch verification of up to 25 token IDs, and a no-wallet
  "prove soulbound" check that simulates a transfer and shows the contract revert.
- **Tests:** Hardhat + Chai/Mocha contract suite.

---

## 3. Reproducible verification

Run these locally to verify the claims:

```bash
npm install
npm run build          # frontend/ — production build succeeds
npm test               # repo root — 95 tests passing
```

At the time of writing:

- `npm run build` — compiled successfully, 18 pages generated
- `npm test` — **95 passing** (V1, V2, and hybrid contract suites)
- Browser smoke test — landing, login, signup, demo login, dashboard, admin,
  verification pages all load with no console errors
- API checks — unauthenticated IPFS upload returns `401`, unknown CID returns
  `404`, rate limiting returns `429`, QR links include contract + chain

---

## 4. Deployed contracts (public addresses)

| Contract | Address | Network |
|---|---|---|
| V1 soulbound credentials | `0x8464135c8F25Da09e49BC8782676a84730C318bC` | Shardeum Testnet, chain `8119` |
| Hybrid / FHE credentials | `0x712516e61C8B383dF4A63CFe83d7701Bce54B03e` | Shardeum Testnet, chain `8119` |

Explorer: https://explorer-mezame.shardeum.org

These addresses are part of the repository configuration. Anyone can query
`owner()`, `isAuthorizedInstitution(address)`, `verifyCredential(tokenId)` and
`revokedCredentials(tokenId)` on the public testnet.

---

## 5. Honest status of the live deployment

The live site currently runs the **demo simulation** successfully. Real-mode
issuance requires secrets that are configured in the Vercel dashboard, not in
the repository:

- `AUTH_NONCE_SECRET`
- `PINATA_JWT` (or `PINATA_API_KEY` + `PINATA_SECRET_KEY`)

Until those are added, `/api/health` reports `ipfs: "disconnected"` and
`/api/auth/nonce` returns `503`. This is intentional fail-closed behaviour —
the app refuses to mint a credential with metadata it cannot actually pin.

Demo-mode credentials are stored in browser `localStorage`; they are **not**
on-chain and must never be presented as on-chain proof.

---

## 6. How to generate real, resumé-grade proof

1. Add the two secrets above to Vercel and redeploy without build cache.
2. Connect a MetaMask wallet with Shardeum testnet SHM.
3. Have the contract owner authorize the institution wallet (V1 `authorizeInstitution`).
4. Issue a real credential via `/issue`.
5. Record this evidence:

| Field | Where to find it |
|---|---|
| Token ID | Success message after issuance / `CredentialIssued` event |
| Transaction hash | MetaMask / Shardeum explorer |
| IPFS CID | `ipfs://...` in the minted token's `tokenURI()` |
| Verification link | `https://verichain-phi.vercel.app/verify/<tokenId>` |
| On-chain result | Output of `verifyCredential(tokenId)` |

6. Keep the QR code, the PDF certificate, and a short screen recording of
   issuance → verification. That is a complete, independently verifiable
   proof-of-skill artifact.

---

## 7. Resumé bullets you can use (truthful today)

- Built a decentralized proof-of-achievement platform with Solidity soulbound
  NFTs, institution authorization, revocation, and on-chain verification.
- Implemented a Next.js 14 / React 18 / Tailwind frontend with wallet auth,
  role-based dashboards, QR verification, and PDF certificates.
- Secured serverless APIs with single-use signed nonces, rate limiting, and
  validated IPFS uploads; removed fabricated metadata fallbacks.
- Added V1-compatible revoke/verify functions to the FHE hybrid contract and a
  Hardhat suite of **95 passing tests** across V1, V2, and hybrid contracts.
- Added an on-chain event activity feed, batch credential verification (25 IDs),
  and a gas-free soulbound proof that demonstrates non-transferability directly
  from the deployed contract.
- Deployed to Vercel with contract integrations on Shardeum testnet.

Do not claim real on-chain issuance until step 6 above has actually been done.
