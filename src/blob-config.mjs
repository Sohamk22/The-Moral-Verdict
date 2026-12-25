// blob-config.mjs
export function blobOptions(env = process.env) {
  if (env.BLOB_STORE_ID) {
    return { storeId: env.BLOB_STORE_ID };
  } else if (env.BLOB_READ_WRITE_TOKEN) {
    return { token: env.BLOB_READ_WRITE_TOKEN };
  } else if (env.VERCEL) {
    throw new Error('Private run storage is unavailable');
  } else {
    return null;
  }
}
