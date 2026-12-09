import { Button, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconCloudOff, IconRefresh } from "@tabler/icons-react";
import classes from "./Panel.module.css";

type StakingAccountErrorProps = {
  onRetry: () => void;
  loading: boolean;
};

/** Shown when the staking account could not be loaded (RPC/network failure). */
const StakingAccountError = ({ onRetry, loading }: StakingAccountErrorProps) => (
  <Paper
    withBorder
    p={{ base: "lg", sm: "xl" }}
    radius="lg"
    shadow="sm"
    role="alert"
    className={classes.panel}
  >
    <Stack align="center" gap="md" maw={440} mx="auto" ta="center">
      <ThemeIcon size={56} radius="xl" variant="light" color="red">
        <IconCloudOff size={28} />
      </ThemeIcon>
      <div>
        <Text fz="lg" fw={700}>
          Couldn't load your staking account
        </Text>
        <Text size="xs" c="dimmed" mt={4}>
          The RPC node didn't respond. Try again, or switch to another RPC in
          Settings.
        </Text>
      </div>
      <Button
        variant="light"
        radius="md"
        leftSection={<IconRefresh size={16} />}
        loading={loading}
        onClick={onRetry}
      >
        Try again
      </Button>
    </Stack>
  </Paper>
);

export default StakingAccountError;
