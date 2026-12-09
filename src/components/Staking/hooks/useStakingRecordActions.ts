import { getClaimInstruction, getUnstakeInstruction } from "../../../solana";
import { useStaking, type StakerRecord } from "../context/StakingContext";
import { useStakingTransaction } from "./useStakingTransaction";
import { isClaimCooldownActive } from "../utils";

/** Claim and unstake for one staking record, each with its own pending state. */
export const useStakingRecordActions = (record: StakerRecord) => {
  const { stakingInfo } = useStaking();
  // Mint addresses as read on-chain; the instruction builders fall back to
  // the known constants while pool data is still loading.
  const gfmMintAddress = stakingInfo?.gfmToken.address;
  const sgfmMintAddress = stakingInfo?.sgfmMintAddress;

  const claimTx = useStakingTransaction("Claim failed");
  const unstakeTx = useStakingTransaction("Unstake failed");

  const claim = () =>
    claimTx.mutate(async (context) => {
      if (isClaimCooldownActive(record.lastClaimedTimestamp)) {
        throw new Error("You must wait 1 minute between claims");
      }
      return getClaimInstruction({
        ...context,
        record: record.record,
        gfmMintAddress,
      });
    });

  const unstake = () =>
    unstakeTx.mutate((context) =>
      getUnstakeInstruction({
        ...context,
        record: record.record,
        gfmMintAddress,
        sgfmMintAddress,
      }),
    );

  return {
    claim,
    unstake,
    isClaiming: claimTx.isPending,
    isUnstaking: unstakeTx.isPending,
  };
};
