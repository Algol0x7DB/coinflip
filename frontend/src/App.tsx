import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "flip", type: "function", stateMutability: "payable", inputs: [{ name: "guess", type: "bool" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "getFlip", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "player", type: "address" }, { name: "guess", type: "bool" }, { name: "result", type: "bool" }, { name: "won", type: "bool" }, { name: "amount", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "houseBalance", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "winnings", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "losses", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalFlips", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#4ade80";

export default function App() {
  const { address } = useAccount();
  const [guess, setGuess] = useState<boolean>(true);
  const [bet, setBet] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [lastFlipId, setLastFlipId] = useState<bigint | undefined>();
  const [animating, setAnimating] = useState(false);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalFlips" });
  const { data: house } = useReadContract({ address: ADDR, abi: ABI, functionName: "houseBalance" });
  const { data: myWins } = useReadContract({ address: ADDR, abi: ABI, functionName: "winnings", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myLosses } = useReadContract({ address: ADDR, abi: ABI, functionName: "losses", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: lastFlip, refetch: refetchFlip } = useReadContract({ address: ADDR, abi: ABI, functionName: "getFlip", args: lastFlipId !== undefined ? [lastFlipId] : undefined, query: { enabled: lastFlipId !== undefined } });

  useEffect(() => {
    if (isSuccess) {
      refetch();
      setAnimating(false);
      if (total !== undefined) {
        const newId = BigInt(Number(total));
        setLastFlipId(newId - BigInt(1));
        setTimeout(() => refetchFlip(), 500);
      }
      setTxHash(undefined);
    }
  }, [isSuccess]);

  const doFlip = () => {
    setAnimating(true);
    setLastFlipId(undefined);
    writeContract({ address: ADDR, abi: ABI, functionName: "flip", args: [guess], value: parseEther(bet) }, { onSuccess: h => setTxHash(h) });
  };

  const f = lastFlip as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 500, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🪙 CoinFlip</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} flips • house: {formatUSDC(house as bigint ?? BigInt(0))} USDC</div>
          </div>
          <ConnectButton />
        </div>

        {/* Stats */}
        {address && (
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#4ade80" }}>+{formatUSDC(myWins as bigint ?? BigInt(0))}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Won (USDC)</div>
            </div>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#ef4444" }}>-{formatUSDC(myLosses as bigint ?? BigInt(0))}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Lost (USDC)</div>
            </div>
          </div>
        )}

        {/* Coin */}
        <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 80, marginBottom: 16, transition: "transform 0.3s", transform: animating ? "rotateY(360deg)" : "none" }}>
            {f ? (f.result ? "🦅" : "🦁") : "🪙"}
          </div>

          {f && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: f.won ? "#4ade80" : "#ef4444", marginBottom: 4 }}>
                {f.won ? "🎉 You Won!" : "💸 You Lost"}
              </div>
              <div style={{ fontSize: 14, color: "#94a3b8" }}>
                Guessed {f.guess ? "Heads 🦅" : "Tails 🦁"} • Got {f.result ? "Heads 🦅" : "Tails 🦁"} • {formatUSDC(f.amount)} USDC
              </div>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Pick your side:</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 16 }}>
              <button onClick={() => setGuess(true)} style={{ padding: "12px 24px", background: guess ? ACCENT : "#0f172a", color: guess ? "#000" : "#94a3b8", border: `2px solid ${guess ? ACCENT : "#334155"}`, borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 16 }}>🦅 Heads</button>
              <button onClick={() => setGuess(false)} style={{ padding: "12px 24px", background: !guess ? ACCENT : "#0f172a", color: !guess ? "#000" : "#94a3b8", border: `2px solid ${!guess ? ACCENT : "#334155"}`, borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 16 }}>🦁 Tails</button>
            </div>
            <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Bet amount (USDC) — win 2x</div>
            <input value={bet} onChange={e => setBet(e.target.value)} type="number" step="0.001" style={{ width: 140, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 14, textAlign: "center" }} />
          </div>

          {!address ? (
            <div style={{ color: "#64748b" }}>Connect wallet to play</div>
          ) : (
            <button onClick={doFlip} disabled={isPending} style={{ padding: "14px 40px", background: ACCENT, color: "#000", border: "none", borderRadius: 12, cursor: isPending ? "not-allowed" : "pointer", fontWeight: 700, fontSize: 18 }}>
              {isPending ? "Flipping..." : "🪙 FLIP!"}
            </button>
          )}
        </div>

        <div style={{ background: "#1e293b", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#64748b", textAlign: "center" }}>
          50/50 chance • Win 2x your bet • House covers losing bets
        </div>
      </div>
    </div>
  );
}
