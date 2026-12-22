export function localDirectory() {
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) return undefined;
  return process.env.TREE_LOCAL_DATA_DIR;
}

export function isMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
