import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "mint", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "endorse", type: "function", stateMutability: "nonpayable", inputs: [{ name: "badgeId", type: "uint256" }], outputs: [] },
  { name: "getBadge", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "owner", type: "address" }, { name: "name", type: "string" }, { name: "description", type: "string" }, { name: "endorsements", type: "uint256" }, { name: "mintedAt", type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "hasEndorsed", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ type: "bool" }] },
] as const;

const AC = "#ec4899";

export default function App() {
  const { isConnected, address } = useAccount();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [viewId, setViewId] = useState("");
  const [done, setDone] = useState<string | null>(null);

  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total", query: { refetchInterval: 8000 } });
  const { data: badgeData } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBadge", args: [BigInt(viewId || "0")], query: { enabled: viewId !== "" && !isNaN(+viewId) } });
  const { data: endorsed } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasEndorsed", args: [BigInt(viewId || "0"), address!], query: { enabled: !!address && viewId !== "" && !isNaN(+viewId) } });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone("ok"); setTimeout(() => setDone(null), 3000); }
  const isLoading = isPending || isConfirming;

  const b = badgeData as any;

  return (
    <div className="min-h-screen bg-[#080b14]">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-80px] left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full blur-[100px]" style={{ background: `${AC}15` }} />
      </div>
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏅</span>
          <span className="font-bold text-white text-lg">Arc<span style={{ color: AC }}>Badge</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Arc Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-lg mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏅</div>
          <h1 className="text-3xl font-black text-white mb-2">On-chain <span style={{ color: AC }}>Badges</span></h1>
          <p className="text-slate-400 text-sm">Mint achievement badges on Arc. Get endorsed by the community.</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700">
            <span className="text-slate-400 text-sm">{total ? Number(total) : 0} badges minted</span>
          </div>
        </div>
        <div className="space-y-4">
          {!isConnected ? (
            <div className="text-center py-8 text-slate-500">Connect wallet to mint a badge</div>
          ) : (
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5">
              <h2 className="font-bold text-white mb-4">🏅 Mint Badge</h2>
              <div className="space-y-3 mb-4">
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Badge name (e.g. Arc Pioneer, DeFi Builder)" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-pink-500/60" />
                <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Description of your achievement..." rows={2}
                  className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-pink-500/60 resize-none" />
              </div>
              {done === "ok" ? (
                <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>🏅 Badge minted!</div>
              ) : (
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "mint", args: [name, desc] })}
                  disabled={isLoading || !name}
                  className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: AC }}>
                  {isLoading ? (isPending ? "Confirm..." : "Minting...") : "🏅 Mint Badge"}
                </button>
              )}
              {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
            </div>
          )}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5">
            <h2 className="font-bold text-white mb-3">🔍 View & Endorse</h2>
            <input type="number" value={viewId} onChange={e => setViewId(e.target.value)} placeholder={`Badge ID (0 – ${total ? Number(total) - 1 : 0})`}
              className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none focus:border-pink-500/60 mb-3" />
            {b && (
              <div className="rounded-xl p-4 border border-pink-500/30 bg-pink-500/5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-white font-bold">🏅 {b[1]}</p>
                    <p className="text-slate-400 text-xs mt-1">{b[2]}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-pink-500/20 text-pink-300">{b[3]?.toString()} endorsements</span>
                </div>
                <p className="text-slate-500 text-xs font-mono mb-3">{b[0]?.slice(0,10)}...</p>
                {isConnected && !endorsed && b[0]?.toLowerCase() !== address?.toLowerCase() && (
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "endorse", args: [BigInt(viewId)] })}
                    disabled={isLoading}
                    className="w-full py-2 rounded-xl font-bold text-xs text-white disabled:opacity-50" style={{ background: AC }}>
                    {isLoading ? "Endorsing..." : "👍 Endorse"}
                  </button>
                )}
                {endorsed && <p className="text-center text-xs text-slate-500">You endorsed this badge</p>}
              </div>
            )}
          </div>
        </div>
        <footer className="mt-10 text-center text-xs text-slate-600">
          <p>ArcBadge · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p>
        </footer>
      </main>
    </div>
  );
}