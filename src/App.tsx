import { Box, Container } from "@mantine/core";
import Header from "./components/layout/Header/Header";
import Footer from "./components/layout/Footer/Footer";
import Staking from "./components/Staking";
import { ErrorBoundary, ErrorFallback } from "./components/ErrorBoundary";

export const App = () => (
  <Box className="App">
    <a href="#main-content" className="skip-to-content">
      Skip to main content
    </a>
    <Box className="layout">
      <Header />
      <Box component="main" id="main-content" className="main">
        <Container size="md" my="md" px={{ xs: "md", sm: "xl" }}>
          <ErrorBoundary fallback={ErrorFallback}>
            <Staking />
          </ErrorBoundary>
        </Container>
      </Box>
    </Box>
    <Footer />
  </Box>
);
