import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fb7185";

const ABI = [
  { name: "challenge", type: "function", stateMutability: "payable", inputs: [{ name: "opponent", type: "address" }, { name: "judge", type: "address" }, { name: "description", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "accept", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "resolve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "winner", type: "address" }], outputs: [] },
  { name: "getBet", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "challenger", type: "address" }, { name: "opponent", type: "address" }, { name: "judge", type: "address" }, { name: "description", type: "string" }, { name: "stake", type: "uint256" }, { name: "accepted", type: "bool" }, { name: "resolved", type: "bool" }, { name: "winner", type: "address" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyBets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalBets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Bet = { challenger: string; opponent: string; judge: string; description: string; stake: bigint; accepted: boolean; resolved: boolean; winner: string };

function BetCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBet", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const bet = data as Bet;
  const isOpponent = address?.toLowerCase() === bet.opponent.toLowerCase();
  const isJudge = address?.toLowerCase() === bet.judge.toLowerCase();
  const status = bet.resolved ? "Resolved" : bet.accepted ? "Active" : "Pending";
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>{bet.description}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: bet.resolved ? "#1e2533" : bet.accepted ? "#15803d22" : "#92400e22", color: bet.resolved ? "#64748b" : bet.accepted ? "#4ade80" : "#fbbf24" }}>{status}</span>
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Stake: <span style={{ color: ACCENT }}>{formatEther(bet.stake)} ETH each</span></div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Challenger: {bet.challenger.slice(0, 10)}...</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Opponent: {bet.opponent.slice(0, 10)}...</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: bet.resolved ? 4 : 12 }}>Judge: {bet.judge.slice(0, 10)}...</div>
      {bet.resolved && <div style={{ fontSize: 12, color: "#4ade80", marginBottom: 12 }}>Winner: {bet.winner.slice(0, 10)}...</div>}
      {!bet.accepted && !bet.resolved && isOpponent && (
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "accept", args: [id], value: bet.stake })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Accepting..." : "Accept Bet"}
        </button>
      )}
      {bet.accepted && !bet.resolved && isJudge && (
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "resolve", args: [id, bet.challenger as `0x${string}`] })} disabled={isPending || isLoading}>
            Challenger Wins
          </button>
          <button style={{ ...s.btn, background: "#374151", color: "#e2e8f0", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "resolve", args: [id, bet.opponent as `0x${string}`] })} disabled={isPending || isLoading}>
            Opponent Wins
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"bets" | "create">("bets");
  const [form, setForm] = useState({ opponent: "", judge: "", description: "", stake: "0.01" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBets" });
  const ids = Array.from({ length: Number(total ?? 0) }, (_, i) => BigInt(i)).reverse().slice(0, 15);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎲 ChainBet</div><div style={{ fontSize: 13, color: "#64748b" }}>2-party on-chain bets with a judge • {total?.toString() ?? 0} bets</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to place bets</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "bets")} onClick={() => setTab("bets")}>All Bets</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Challenge</button>
          </div>
          {tab === "bets" && <div>{ids.length ? ids.map(id => <BetCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No bets yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Issue a Challenge</div>
              <label style={s.label}>Opponent Address</label>
              <input style={s.input} value={form.opponent} onChange={e => setForm({ ...form, opponent: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Judge Address</label>
              <input style={s.input} value={form.judge} onChange={e => setForm({ ...form, judge: e.target.value })} placeholder="0x..." />
              <label style={s.label}>What's the bet?</label>
              <input style={s.input} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="I bet that..." />
              <label style={s.label}>Your Stake (ETH)</label>
              <input type="number" style={s.input} value={form.stake} onChange={e => setForm({ ...form, stake: e.target.value })} step="0.01" />
              <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 14 }}>Opponent must match your stake. Judge decides the winner.</div>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "challenge", args: [form.opponent as `0x${string}`, form.judge as `0x${string}`, form.description], value: parseEther(form.stake || "0") })} disabled={isPending || confirming}>
                {isPending || confirming ? "Challenging..." : "Issue Challenge 🎲"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
