type PublicErrorReport = {
  category: "frontend" | "performance";
  severity: "info" | "warning" | "error" | "critical";
  metadata?: {
    mechanism?: string | undefined;
    line?: number | undefined;
    col?: number | undefined;
    duration?: number | undefined;
  } | undefined;
};

/** Public reports must never persist caller-controlled prose or identifiers. */
export function publicErrorDiagnostics(report: PublicErrorReport) {
  const mechanism = report.metadata?.mechanism;
  const knownMechanism = mechanism === "window.onerror" || mechanism === "unhandledrejection"
    ? mechanism
    : "manual";
  const metadata: Record<string, string | number> = { mechanism: knownMechanism };
  for (const key of ["line", "col", "duration"] as const) {
    const value = report.metadata?.[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) metadata[key] = value;
  }
  return {
    category: report.category,
    severity: report.severity,
    message: report.category === "performance"
      ? "Client performance report"
      : knownMechanism === "window.onerror"
        ? "Unhandled browser error"
        : knownMechanism === "unhandledrejection"
          ? "Unhandled browser promise rejection"
          : "Client error report",
    stack: null,
    route: null,
    userAgent: null,
    metadata,
  };
}