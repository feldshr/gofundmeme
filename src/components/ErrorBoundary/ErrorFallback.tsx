import { Button, Container, Stack, Text, Title } from "@mantine/core";
import type { ErrorFallbackProps } from "./ErrorBoundary";
import { getErrorMessage } from "./getErrorMessage";

/** Themed fallback: must render inside the Mantine provider. */
export const ErrorFallback = ({ error, reset }: ErrorFallbackProps) => (
  <Container size="sm" py="xl" role="alert">
    <Stack align="center" gap="md">
      <Title order={3}>Something went wrong</Title>
      <Text c="dimmed" size="sm" ta="center">
        {getErrorMessage(error)}
      </Text>
      <Button variant="light" color="red" onClick={reset}>
        Try again
      </Button>
    </Stack>
  </Container>
);
