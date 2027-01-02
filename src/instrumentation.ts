export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerServerI18nRuntime } =
      await import("i18n/server/requestLocale");
    registerServerI18nRuntime();
  }
}
