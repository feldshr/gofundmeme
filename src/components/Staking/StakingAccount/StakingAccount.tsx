import {
  Box,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { IconWallet } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useMemo } from "react";
import { useAnchorProvider, useRoot } from "../../../providers/hooks";
import {
  getCreateStakerAccountInstruction,
  GFM_DECIMALS,
  GFM_PUBLIC_KEY,
  sGFM_PUBLIC_KEY,
} from "../../../solana";
import {
  getStakingAccountOptions,
  getTokenBalanceOptions,
} from "../../../query/queryOptions";
import ConnectWalletButton from "../../ConnectWalletButton";
import StakingRecords from "../StakingRecords/StakingRecords";
import StakeForm from "../StakeForm/StakeForm";
import CreateAccountPanel from "./CreateAccountPanel";
import StakingAccountError from "./StakingAccountError";
import AccountSummary from "./AccountSummary";
import panelClasses from "./Panel.module.css";
import { useStaking } from "../context/StakingContext";
import { useSendTransaction } from "../../../hooks/useSendTransaction";
import { calculateRecordClaimableRewards } from "../utils";

const StakingAccount = () => {
  const { gfmRate, solRate } = useRoot();
  const { stakingInfo } = useStaking();
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const { anchorProvider } = useAnchorProvider();
  const { mutate: sendCreateAccount, isPending: createAccountLoading } =
    useSendTransaction("Account Initialization Failed");

  const {
    isPending: stakingAccountLoading,
    isError: stakingAccountError,
    isRefetching: stakingAccountRefetching,
    data: stakingAccount,
    refetch: refetchStakingAccount,
  } = useQuery(getStakingAccountOptions(anchorProvider, publicKey));

  const { data: availableBalance } = useQuery(
    getTokenBalanceOptions(connection, publicKey, GFM_PUBLIC_KEY, GFM_DECIMALS),
  );

  const { data: stakedBalance } = useQuery(
    getTokenBalanceOptions(
      connection,
      publicKey,
      sGFM_PUBLIC_KEY,
      GFM_DECIMALS,
    ),
  );

  const totalClaimableRewards = useMemo(() => {
    if (!stakingAccount?.records || !stakingInfo?.cumulativeRewardsPerToken)
      return 0;
    return stakingAccount.records.reduce((acc, rec) => {
      return (
        acc +
        calculateRecordClaimableRewards(
          rec,
          stakingInfo.cumulativeRewardsPerToken,
        )
      );
    }, 0);
  }, [stakingAccount?.records, stakingInfo?.cumulativeRewardsPerToken]);

  const poolSharePercent = useMemo(() => {
    if (
      !stakedBalance ||
      !stakingInfo?.totalStakedTokens ||
      stakingInfo.totalStakedTokens <= 0
    ) {
      return 0;
    }
    return (stakedBalance / stakingInfo.totalStakedTokens) * 100;
  }, [stakedBalance, stakingInfo?.totalStakedTokens]);

  const handleCreateAccount = () =>
    sendCreateAccount(({ provider, owner }) =>
      getCreateStakerAccountInstruction({ provider, staker: owner }),
    );

  if (!publicKey) {
    return (
      <Paper
        withBorder
        p={{ base: "lg", sm: "xl" }}
        radius="lg"
        shadow="sm"
        className={panelClasses.panel}
        ta="center"
      >
        <Stack align="center" gap="md" maw={440} mx="auto">
          <ThemeIcon size={56} radius="xl" variant="light" color="teal">
            <IconWallet size={28} />
          </ThemeIcon>
          <Box>
            <Text fz="lg" fw={700}>
              Connect Wallet to Stake
            </Text>
            <Text size="xs" c="dimmed" mt={4}>
              Connect your Solana wallet to view your portfolio, stake $GFM
              tokens, and collect protocol fee distributions in $SOL.
            </Text>
          </Box>
          <ConnectWalletButton size="md" radius="md" />
        </Stack>
      </Paper>
    );
  }

  if (stakingAccountLoading) {
    return (
      <Grid gutter="md">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Skeleton height={280} radius="lg" />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Skeleton height={280} radius="lg" />
        </Grid.Col>
      </Grid>
    );
  }

  if (stakingAccountError) {
    return (
      <StakingAccountError
        onRetry={() => refetchStakingAccount()}
        loading={stakingAccountRefetching}
      />
    );
  }

  if (!stakingAccount) {
    return (
      <CreateAccountPanel
        onCreate={handleCreateAccount}
        loading={createAccountLoading}
      />
    );
  }

  return (
    <Box>
      <Grid gutter="md" align="stretch">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <AccountSummary
            availableBalance={availableBalance}
            stakedBalance={stakedBalance}
            claimedRewards={stakingAccount?.claimedRewards}
            claimableRewards={totalClaimableRewards}
            poolSharePercent={poolSharePercent}
            gfmRate={gfmRate}
            solRate={solRate}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <StakeForm availableBalance={availableBalance} />
        </Grid.Col>
      </Grid>

      <Divider my="lg" />

      <StakingRecords list={stakingAccount?.records || []} />
    </Box>
  );
};

export default StakingAccount;
