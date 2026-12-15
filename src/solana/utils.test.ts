import {
  type Account,
  getAccount,
  getMint,
  type Mint,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ComputeBudgetInstruction,
  type Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  type Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  COMPUTE_UNIT_LIMIT_OPTIONS,
  COMPUTE_UNIT_PRICE_LIMITS,
} from "./priorityFee";
import { getBalance, sendTransaction, waitForTransaction } from "./utils";
import { SOL_PUBLIC_KEY } from "./constants";

vi.mock("@solana/spl-token", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@solana/spl-token")>()),
  getAccount: vi.fn(),
  getMint: vi.fn(),
}));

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

    const send = (
      instructions:
        TransactionInstruction | TransactionInstruction[] = instruction,
    ) =>
      sendTransaction({
        connection: connection as unknown as Connection,
        payer,
        instructions,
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

  // An instruction that only lists accounts: no program ever runs it, so the
  // program ID and the data do not matter.
  const instructionWith = (
    ...keys: { pubkey: PublicKey; isWritable: boolean }[]
  ) =>
    new TransactionInstruction({
      programId: Keypair.generate().publicKey,
      keys: keys.map((key) => ({ ...key, isSigner: false })),
    });

  it("asks for prices of writable accounts only", async () => {
    const { send, getRecentPrices } = setup();
    const writable = Keypair.generate().publicKey;
    const readonly = Keypair.generate().publicKey;

    await send([
      instructionWith(
        { pubkey: writable, isWritable: true },
        { pubkey: readonly, isWritable: false },
      ),
    ]);

    expect(getRecentPrices).toHaveBeenCalledWith([writable]);
  });

  it("lists an account used by several instructions once", async () => {
    const { send, getRecentPrices } = setup();
    const writable = Keypair.generate().publicKey;

    await send([
      instructionWith({ pubkey: writable, isWritable: true }),
      instructionWith({ pubkey: writable, isWritable: true }),
    ]);

    expect(getRecentPrices).toHaveBeenCalledWith([writable]);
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

const createConnection = (getSignatureStatuses: ReturnType<typeof vi.fn>) =>
  ({ getSignatureStatuses }) as unknown as Connection;

// The shape the RPC returns: one status per signature.
const statusResponse = (
  confirmationStatus: "processed" | "confirmed" | "finalized",
  err: unknown = null,
) => ({
  context: { slot: 1 },
  value: [{ slot: 1, confirmations: null, err, confirmationStatus }],
});

describe("waitForTransaction", () => {
  it("resolves when the transaction is already confirmed", async () => {
    const connection = createConnection(
      vi.fn().mockResolvedValue(statusResponse("confirmed")),
    );

    await expect(waitForTransaction("signature", connection)).resolves.toBe(
      true,
    );
  });

  it("rejects when the transaction failed", async () => {
    const connection = createConnection(
      vi
        .fn()
        .mockResolvedValue(
          statusResponse("confirmed", { InstructionError: [0, "Custom"] }),
        ),
    );

    await expect(waitForTransaction("signature", connection)).rejects.toThrow(
      'Transaction failed: {"InstructionError":[0,"Custom"]}',
    );
  });

  it("rejects when the RPC request fails", async () => {
    const connection = createConnection(
      vi.fn().mockRejectedValue(new Error("RPC down")),
    );

    await expect(waitForTransaction("signature", connection)).rejects.toThrow(
      "RPC down",
    );
  });

  it("rejects at once when the signal is already aborted", async () => {
    const connection = createConnection(
      vi.fn().mockResolvedValue(statusResponse("confirmed")),
    );

    const controller = new AbortController();
    controller.abort();

    await expect(
      waitForTransaction(
        "signature",
        connection,
        "finalized",
        120_000,
        controller.signal,
      ),
    ).rejects.toThrow("Transaction confirmation aborted");
  });

  it("does not ask the RPC when the signal is already aborted", async () => {
    const getSignatureStatuses = vi.fn();
    const connection = createConnection(getSignatureStatuses);

    const controller = new AbortController();
    controller.abort();

    await waitForTransaction(
      "signature",
      connection,
      "confirmed",
      120_000,
      controller.signal,
    ).catch(() => {});

    expect(getSignatureStatuses).not.toHaveBeenCalled();
  });
});

describe("waitForTransaction over time", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the RPC again after 3 seconds", async () => {
    const getSignatureStatuses = vi
      .fn()
      .mockResolvedValue(statusResponse("processed"));
    const connection = createConnection(getSignatureStatuses);

    waitForTransaction("signature", connection).catch(() => {});

    await vi.advanceTimersByTimeAsync(0);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(2);
  });

  it("resolves once the transaction becomes confirmed", async () => {
    const getSignatureStatuses = vi
      .fn()
      .mockResolvedValueOnce(statusResponse("processed")) // 1st call
      .mockResolvedValue(statusResponse("confirmed")); // every call after
    const connection = createConnection(getSignatureStatuses);

    const result = waitForTransaction("signature", connection);

    await vi.advanceTimersByTimeAsync(0);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    await expect(result).resolves.toBe(true);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(2);
  });

  it("does not resolve on confirmed when finalized is required", async () => {
    const getSignatureStatuses = vi
      .fn()
      .mockResolvedValue(statusResponse("confirmed"));
    const connection = createConnection(getSignatureStatuses);

    waitForTransaction("signature", connection, "finalized").catch(() => {});

    await vi.advanceTimersByTimeAsync(8_000);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(3);
  });

  it("rejects when the transaction is not confirmed in time", async () => {
    const getSignatureStatuses = vi
      .fn()
      .mockResolvedValue(statusResponse("processed"));
    const connection = createConnection(getSignatureStatuses);

    const result = waitForTransaction(
      "signature",
      connection,
      "confirmed",
      10_000,
    );
    const assertion = expect(result).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(12_000);
    await assertion;
  });

  it("stops asking the RPC once aborted", async () => {
    const getSignatureStatuses = vi
      .fn()
      .mockResolvedValue(statusResponse("processed"));
    const connection = createConnection(getSignatureStatuses);

    const controller = new AbortController();

    const result = waitForTransaction(
      "signature",
      connection,
      "confirmed",
      120_000,
      controller.signal,
    );
    await vi.advanceTimersByTimeAsync(4_000);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(2);
    controller.abort();
    await expect(result).rejects.toThrow("Transaction confirmation aborted");

    await vi.advanceTimersByTimeAsync(3_000);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(2);
  });

  it("stops asking the RPC when aborted during a request", async () => {
    let answer!: (value: unknown) => void;
    const getSignatureStatuses = vi
      .fn()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      ) // 1st call hangs
      .mockResolvedValue(statusResponse("processed")); // later calls
    const connection = createConnection(getSignatureStatuses);

    const controller = new AbortController();

    const result = waitForTransaction(
      "signature",
      connection,
      "confirmed",
      120_000,
      controller.signal,
    );
    const assertion = expect(result).rejects.toThrow(
      "Transaction confirmation aborted",
    );
    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    await assertion;
    answer(statusResponse("processed"));
    await vi.advanceTimersByTimeAsync(3_000);
    expect(getSignatureStatuses).toHaveBeenCalledTimes(1);
  });
});

describe("getBalance", () => {
  const wallet = Keypair.generate().publicKey;

  const setup = () => {
    const getBalanceMock = vi.fn().mockResolvedValue(1_500_000_000);
    const connection = { getBalance: getBalanceMock } as unknown as Connection;
    return { getBalanceMock, connection };
  };

  it("returns 0 when no wallet is connected", async () => {
    const { getBalanceMock, connection } = setup();
    const result = await getBalance({
      connection,
      walletAddress: null,
    });
    expect(result).toBe(0);
    expect(getBalanceMock).not.toHaveBeenCalled();
  });

  it("returns the SOL balance of the wallet", async () => {
    const { getBalanceMock, connection } = setup();
    const result = await getBalance({
      connection,
      walletAddress: wallet,
    });
    expect(result).toBe(1.5);
    expect(getBalanceMock).toHaveBeenCalledWith(wallet, expect.anything());
  });
});

describe("getBalance of a token", () => {
  const wallet = Keypair.generate().publicKey;
  const mint = Keypair.generate().publicKey;
  const connection = {} as unknown as Connection;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.mocked(getAccount).mockReset();
    vi.mocked(getMint).mockReset();
  });

  it("returns the token balance using the given decimals", async () => {
    vi.mocked(getAccount).mockResolvedValue({ amount: 2_500_000n } as Account);

    const result = await getBalance({
      connection,
      walletAddress: wallet,
      mintAddress: mint,
      decimals: 6,
    });

    expect(result).toBe(2.5);
    expect(getMint).not.toHaveBeenCalled();
  });

  it("reads decimals from the mint when they are not given", async () => {
    vi.mocked(getAccount).mockResolvedValue({ amount: 2_500_000n } as Account);
    vi.mocked(getMint).mockResolvedValue({ decimals: 6 } as Mint);

    const result = await getBalance({
      connection,
      walletAddress: wallet,
      mintAddress: mint,
    });

    expect(result).toBe(2.5);
    expect(getMint).toHaveBeenCalledWith(connection, mint, expect.anything());
  });

  it("requests the mint and the token account at the same time", async () => {
    // The mint never answers: if the code waited for it, the token account
    // would not be requested yet.
    vi.mocked(getMint).mockReturnValue(new Promise(() => {}));
    vi.mocked(getAccount).mockResolvedValue({ amount: 2_500_000n } as Account);

    void getBalance({ connection, walletAddress: wallet, mintAddress: mint });
    await Promise.resolve();

    expect(getAccount).toHaveBeenCalled();
  });

  it("uses 9 decimals for wrapped SOL without asking the mint", async () => {
    vi.mocked(getAccount).mockResolvedValue({
      amount: 1_500_000_000n,
    } as Account);

    const result = await getBalance({
      connection,
      walletAddress: wallet,
      mintAddress: SOL_PUBLIC_KEY,
    });

    expect(result).toBe(1.5);
    expect(getMint).not.toHaveBeenCalled();
  });

  it("returns 0 when the token account does not exist", async () => {
    vi.mocked(getAccount).mockRejectedValue(new TokenAccountNotFoundError());

    const result = await getBalance({
      connection,
      walletAddress: wallet,
      mintAddress: mint,
      decimals: 6,
    });

    expect(result).toBe(0);
  });

  it("rethrows other errors", async () => {
    vi.mocked(getAccount).mockRejectedValue(new Error("RPC down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      getBalance({
        connection,
        walletAddress: wallet,
        mintAddress: mint,
        decimals: 6,
      }),
    ).rejects.toThrow("RPC down");
  });
});
