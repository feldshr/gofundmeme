import {
  type Commitment,
  ComputeBudgetProgram,
  type Connection,
  PublicKey,
  type SendOptions,
  type TransactionSignature,
  Transaction,
  type TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import {
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import BN from "bn.js";
import Decimal from "decimal.js";
import { COMMITMENT, SOL_PUBLIC_KEY } from "./constants";
import {
  COMPUTE_UNIT_LIMIT_OPTIONS,
  COMPUTE_UNIT_PRICE_LIMITS,
  getComputeUnitLimit,
  getComputeUnitPrice,
  MAX_COMPUTE_UNIT_LIMIT,
} from "./priorityFee";
export interface BalanceParams {
  connection: Connection;
  walletAddress: PublicKey | null;
  /** Omit for the native SOL balance. */
  mintAddress?: PublicKey;
  /** Pass to skip the `getMint` request. */
  decimals?: number;
}

/**
 * SOL balance (no `mintAddress`) or SPL token balance of a wallet.
 * Returns 0 when there is no wallet or the token account does not exist.
 */
export async function getBalance({
  connection: conn,
  walletAddress,
  mintAddress,
  decimals,
}: BalanceParams): Promise<number> {
  if (!walletAddress) return 0;

  // Native SOL balance
  if (!mintAddress) {
    const lamports = await conn.getBalance(walletAddress, COMMITMENT);
    return adjustDecimals(new BN(lamports.toString()), 9);
  }

  // SPL Token / Wrapped SOL balance
  try {
    const ata = getAssociatedTokenAddressSync(mintAddress, walletAddress, true);
    const isWsol = mintAddress.equals(SOL_PUBLIC_KEY);

    // No `await` inside the array: both requests have to start before
    // Promise.all waits for them, or they would run one after the other.
    const [resolvedDecimals, account] = await Promise.all([
      decimals ??
        (isWsol
          ? 9
          : getMint(conn, mintAddress, COMMITMENT).then(
              (mint) => mint.decimals,
            )),
      getAccount(conn, ata, COMMITMENT),
    ]);

    return adjustDecimals(new BN(account.amount.toString()), resolvedDecimals);
  } catch (error: unknown) {
    if (
      error instanceof TokenAccountNotFoundError ||
      (error as Error)?.name === "TokenAccountNotFoundError" ||
      (error as Error)?.message?.includes("could not find account")
    ) {
      return 0;
    }
    console.error("Failed to fetch token balance:", error);
    throw error;
  }
}
const CONFIRMATION_LEVELS: Record<string, number> = {
  processed: 1,
  confirmed: 2,
  finalized: 3,
};

export const waitForTransaction = (
  signature: string,
  connection: Connection,
  confirmationStatus: "processed" | "confirmed" | "finalized" = "confirmed",
  timeout = 120_000,
  signal?: AbortSignal,
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new Error("Transaction confirmation aborted"));
    }

    const conn = connection;
    const startTime = Date.now();
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const onAbort = () => {
      if (timeoutId) clearTimeout(timeoutId);
      reject(new Error("Transaction confirmation aborted"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
    };

    const checkTransactionStatus = async () => {
      if (signal?.aborted) {
        cleanup();
        return;
      }

      try {
        const statuses = await conn.getSignatureStatuses([signature], {
          searchTransactionHistory: true,
        });
        const status = statuses?.value[0];

        if (status) {
          if (status.err) {
            cleanup();
            return reject(
              new Error(`Transaction failed: ${JSON.stringify(status.err)}`),
            );
          }

          const currentLevel = status.confirmationStatus
            ? (CONFIRMATION_LEVELS[status.confirmationStatus] ?? 0)
            : 0;
          const targetLevel = CONFIRMATION_LEVELS[confirmationStatus] ?? 2;

          if (currentLevel >= targetLevel) {
            cleanup();
            return resolve(true);
          }
        }

        if (Date.now() - startTime > timeout) {
          cleanup();
          return reject(new Error("Transaction confirmation timed out"));
        }

        timeoutId = setTimeout(checkTransactionStatus, 3_000);
      } catch (error) {
        cleanup();
        reject(error);
      }
    };

    checkTransactionStatus();
  });
};

export const adjustDecimals = (
  amount: number | BN | Decimal | bigint,
  decimals: number = 9,
): number => {
  return new Decimal(amount.toString())
    .div(new Decimal(10).pow(decimals))
    .toNumber();
};

/** The wallet adapter's `sendTransaction` (signs and sends in one step). */
export type WalletSendTransaction = (
  transaction: Transaction,
  connection: Connection,
  options?: SendOptions,
) => Promise<TransactionSignature>;

export interface SendTransactionOptions {
  connection: Connection;
  payer: PublicKey;
  instructions: TransactionInstruction | TransactionInstruction[];
  walletSendTransaction: WalletSendTransaction;
  /** Recent compute unit prices for the given writable accounts. */
  getRecentPrices: (accounts: PublicKey[]) => Promise<number[]>;
  commitment?: Commitment;
}

/**
 * Builds a transaction with priority fee instructions and hands it to the
 * wallet to sign and send. Wallet Standard wallets use signAndSendTransaction,
 * which wallets prefer over sign-then-send (fewer warnings, better delivery).
 *
 * - Compute unit limit: from a simulation of `instructions`
 *   (getComputeUnitLimit); the fallback when the simulation request fails.
 * - Compute unit price: from `getRecentPrices` for the writable accounts of
 *   `instructions` (getComputeUnitPrice); the minimum when that fails.
 * - The limit and price instructions come first, then `instructions`.
 * - Throws, without asking the wallet, when the simulation shows the
 *   transaction would fail.
 */
export async function sendTransaction({
  connection,
  payer,
  instructions,
  walletSendTransaction,
  getRecentPrices,
  commitment = COMMITMENT,
}: SendTransactionOptions): Promise<string> {
  const ours = Array.isArray(instructions) ? instructions : [instructions];

  // The three requests do not depend on each other: run them together.
  const [simulation, recentPrices, { blockhash, lastValidBlockHeight }] =
    await Promise.all([
      simulate(connection, payer, ours, commitment).catch(() => undefined),
      getRecentPrices(getWritableAccounts(ours)).catch(() => []),
      connection.getLatestBlockhash(commitment),
    ]);

  if (simulation?.err) {
    throw new Error(`Simulation failed: ${JSON.stringify(simulation.err)}`);
  }

  const units = getComputeUnitLimit(
    simulation?.unitsConsumed,
    COMPUTE_UNIT_LIMIT_OPTIONS,
  );
  const microLamports = getComputeUnitPrice(
    recentPrices,
    COMPUTE_UNIT_PRICE_LIMITS,
  );

  const transaction = new Transaction().add(
    ComputeBudgetProgram.setComputeUnitLimit({ units }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports }),
    ...ours,
  );
  transaction.feePayer = payer;
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;

  return walletSendTransaction(transaction, connection, {
    preflightCommitment: commitment,
  });
}

/**
 * Runs `instructions` on the RPC node without sending them, to learn how many
 * compute units they use. The limit is raised to the maximum so the
 * simulation itself never runs out of units.
 */
const simulate = async (
  connection: Connection,
  payer: PublicKey,
  instructions: TransactionInstruction[],
  commitment: Commitment,
) => {
  const message = new TransactionMessage({
    payerKey: payer,
    // Replaced by the node (`replaceRecentBlockhash`), so any value will do.
    recentBlockhash: PublicKey.default.toBase58(),
    instructions: [
      ComputeBudgetProgram.setComputeUnitLimit({
        units: MAX_COMPUTE_UNIT_LIMIT,
      }),
      ...instructions,
    ],
  }).compileToV0Message();

  const { value } = await connection.simulateTransaction(
    new VersionedTransaction(message),
    { sigVerify: false, replaceRecentBlockhash: true, commitment },
  );
  return value;
};

/** Accounts the instructions write to, each once. */
const getWritableAccounts = (
  instructions: TransactionInstruction[],
): PublicKey[] => {
  const accounts = new Map<string, PublicKey>();
  for (const { keys } of instructions) {
    for (const { pubkey, isWritable } of keys) {
      if (isWritable) accounts.set(pubkey.toBase58(), pubkey);
    }
  }
  return [...accounts.values()];
};
