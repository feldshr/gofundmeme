import { describe, expect, it, vi } from "vitest";
import {
  ComputeBudgetInstruction,
  type Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  type Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";
import {
  COMPUTE_UNIT_LIMIT_OPTIONS,
  COMPUTE_UNIT_PRICE_LIMITS,
} from "./priorityFee";
import { sendTransaction } from "./utils";

// Instructions are binary data; these helpers read the numbers back out of
// them so the tests can compare plain values.
const findInstruction = (
  instructions: TransactionInstruction[],
  type: "SetComputeUnitLimit" | "SetComputeUnitPrice",
) =>
  instructions.find(
    (instruction) =>
      ComputeBudgetInstruction.decodeInstructionType(instruction) === type,
  );

const getComputeUnitLimit = (instructions: TransactionInstruction[]) => {
  const instruction = findInstruction(instructions, "SetComputeUnitLimit");
  return instruction
    ? ComputeBudgetInstruction.decodeSetComputeUnitLimit(instruction).units
    : undefined;
};

const getMicroLamports = (instructions: TransactionInstruction[]) => {
  const instruction = findInstruction(instructions, "SetComputeUnitPrice");
  return instruction
    ? Number(
        ComputeBudgetInstruction.decodeSetComputeUnitPrice(instruction)
          .microLamports,
      )
    : undefined;
};

describe("sendTransaction", () => {
  const setup = () => {
    const payer = Keypair.generate().publicKey;
    const recipient = Keypair.generate().publicKey;
    const connection = {
      getLatestBlockhash: vi.fn().mockResolvedValue({
        blockhash: PublicKey.default.toBase58(),
        lastValidBlockHeight: 100,
      }),
      simulateTransaction: vi.fn().mockResolvedValue({
        context: { slot: 1 },
        value: { err: null, logs: [], unitsConsumed: 50_000 },
      }),
    };
    const walletSendTransaction = vi.fn().mockResolvedValue("signature");
    const getRecentPrices = vi.fn().mockResolvedValue([5_000]);
    const instruction = SystemProgram.transfer({
      fromPubkey: payer,
      toPubkey: recipient,
      lamports: 1,
    });

    const send = () =>
      sendTransaction({
        connection: connection as unknown as Connection,
        payer,
        instructions: instruction,
        walletSendTransaction,
        getRecentPrices,
      });

    // The transaction our code handed to the wallet.
    const sentTransaction = (): Transaction =>
      walletSendTransaction.mock.calls[0][0];

    return {
      payer,
      recipient,
      connection,
      walletSendTransaction,
      getRecentPrices,
      instruction,
      send,
      sentTransaction,
    };
  };

  it("limits compute units to the simulation plus 20%", async () => {
    const { send, sentTransaction } = setup();

    await send();

    // The simulation used 50_000 units: 50_000 + 20% = 60_000.
    expect(getComputeUnitLimit(sentTransaction().instructions)).toBe(60_000);
  });

  it("prices compute units from recent prices", async () => {
    const { send, sentTransaction } = setup();

    await send();

    // Recent prices are [5_000]: the median is 5_000, within the limits.
    expect(getMicroLamports(sentTransaction().instructions)).toBe(5_000);
  });

  it("puts the compute budget instructions before ours", async () => {
    const { send, sentTransaction, instruction } = setup();

    await send();

    const instructions = sentTransaction().instructions;
    expect(instructions).toHaveLength(3);
    expect(instructions[2]).toBe(instruction);
  });

  it("sends the wallet's transaction with the payer and a recent blockhash", async () => {
    const { send, sentTransaction, payer } = setup();

    const signature = await send();

    expect(signature).toBe("signature");
    const transaction = sentTransaction();
    expect(transaction.feePayer).toEqual(payer);
    expect(transaction.recentBlockhash).toBe(PublicKey.default.toBase58());
    expect(transaction.lastValidBlockHeight).toBe(100);
  });

  it("asks for prices of the accounts our instruction writes to", async () => {
    const { send, getRecentPrices, payer, recipient } = setup();

    await send();

    expect(getRecentPrices).toHaveBeenCalledWith([payer, recipient]);
  });

  it("uses the fallback limit when the simulation request fails", async () => {
    const { send, sentTransaction, connection } = setup();
    connection.simulateTransaction.mockRejectedValue(new Error("429"));

    await send();

    expect(getComputeUnitLimit(sentTransaction().instructions)).toBe(
      COMPUTE_UNIT_LIMIT_OPTIONS.fallback,
    );
  });

  it("uses the minimum price when recent prices cannot be fetched", async () => {
    const { send, sentTransaction, getRecentPrices } = setup();
    getRecentPrices.mockRejectedValue(new Error("429"));

    await send();

    expect(getMicroLamports(sentTransaction().instructions)).toBe(
      COMPUTE_UNIT_PRICE_LIMITS.min,
    );
  });

  it("throws without asking the wallet when the simulation shows a failure", async () => {
    const { send, connection, walletSendTransaction } = setup();
    connection.simulateTransaction.mockResolvedValue({
      context: { slot: 1 },
      value: { err: "InsufficientFundsForFee", logs: [], unitsConsumed: 0 },
    });

    await expect(send()).rejects.toThrow("Simulation failed");
    expect(walletSendTransaction).not.toHaveBeenCalled();
  });
});
