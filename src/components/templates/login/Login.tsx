import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

import { routePaths } from "config/paths";
import { AuthLocaleSwitch } from "molecules/auth/AuthLocaleSwitch/AuthLocaleSwitch";
import { GoogleAuthSection } from "molecules/auth/GoogleAuthSection";
import { LoginForm } from "organisms/auth/LoginForm/LoginForm";
import { getAppName } from "config/appName";
import { translate } from "i18n/translate";

type LoginTemplateProps = {
  action: Parameters<typeof LoginForm>[0]["action"];
  defaultEmail?: string;
  googleAction?: () => Promise<void>;
  googleErrorMessage?: string;
  registerHref?: string;
};

export function LoginTemplate({
  action,
  defaultEmail = "",
  googleAction,
  googleErrorMessage,
  registerHref = routePaths.register,
}: LoginTemplateProps) {
  return (
    <Box
      component="main"
      sx={{
        alignItems: "center",
        display: "flex",
        minHeight: "100vh",
        py: 8,
      }}
    >
      <Container maxWidth="xs">
        <Paper
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            p: { xs: 4, sm: 5 },
          }}
        >
          <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
            {getAppName()}
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 1, mb: 4 }}>
            {translate("loginUi.Login.subtitle")}
          </Typography>

          {googleAction || googleErrorMessage ? (
            <GoogleAuthSection
              action={googleAction}
              errorMessage={googleErrorMessage}
            />
          ) : null}

          <LoginForm action={action} defaultEmail={defaultEmail} />

          <Typography color="textSecondary" sx={{ mt: 3, textAlign: "center" }}>
            {translate("loginUi.Login.noAccount")}{" "}
            <Link href={registerHref}>
              {translate("loginUi.Login.register")}
            </Link>
          </Typography>
        </Paper>
        <AuthLocaleSwitch />
      </Container>
    </Box>
  );
}
