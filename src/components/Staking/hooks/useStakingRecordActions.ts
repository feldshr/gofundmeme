import { getClaimInstruction, getUnstakeInstruction } from "../../../solana";
import { useStaking, type StakerRecord } from "../context/StakingContext";
import { useSendTransaction } from "../../../hooks/useSendTransaction";
import { isClaimCooldownActive } from "../utils";

/** Claim and unstake for one staking record, each with its own pending state. */
export const useStakingRecordActions = (record: StakerRecord) => {
  const { stakingInfo } = useStaking();
  // Mint addresses as read on-chain; the instruction builders fall back to
  // the known constants while pool data is still loading.
  const gfmMintAddress = stakingInfo?.gfmToken.address;
  const sgfmMintAddress = stakingInfo?.sgfmMintAddress;

  const claimTx = useSendTransaction("Claim failed");
  const unstakeTx = useSendTransaction("Unstake failed");

  const claim = () =>
    claimTx.mutate(async ({ provider, owner }) => {
      if (isClaimCooldownActive(record.lastClaimedTimestamp)) {
        throw new Error("You must wait 1 minute between claims");
      }
      return getClaimInstruction({
        provider,
        staker: owner,
        record: record.record,
        gfmMintAddress,
      });
    });

  const unstake = () =>
    unstakeTx.mutate(({ provider, owner }) =>
      getUnstakeInstruction({
        provider,
        staker: owner,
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
