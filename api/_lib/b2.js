// Backblaze B2 (S3-compatible) request signing.
//
// Presigning and the server-side verify operations (HEAD, ranged GET, copy,
// delete) are signed with node:crypto instead of the AWS SDK so the deployed
// functions stay dependency-free. The presigned PUT format matches the SDK
// output for the same inputs.
import { createHash, createHmac } from 'node:crypto';

const ALGORITHM = 'AWS4-HMAC-SHA256';
const UNSIGNED_PAYLOAD = 'UNSIGNED-PAYLOAD';
const SERVICE = 's3';

function hmac(key, value) {
  return createHmac('sha256', key).update(value, 'utf8').digest();
}

export function sha256Hex(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

// RFC 3986: everything except unreserved characters is percent-encoded.
export function uriEncode(value, encodeSlash = true) {
  let out = '';
  for (const char of String(value)) {
    if (/[A-Za-z0-9\-._~]/.test(char)) out += char;
    else if (char === '/' && !encodeSlash) out += '/';
    else out += [...Buffer.from(char, 'utf8')]
      .map((byte) => `%${byte.toString(16).toUpperCase().padStart(2, '0')}`)
      .join('');
  }
  return out;
}

export function amzDate(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Builds a presigned PUT URL. The content type is a signed header, so B2 stores
 * the type that was signed and the upload must send exactly that value.
 */
export function presignPut({ endpoint, region, accessKeyId, secretAccessKey, bucket, key, contentType, expiresIn, now }) {
  const url = new URL(endpoint);
  const host = url.host;
  const canonicalUri = `/${uriEncode(`${bucket}/${key}`, false)}`;
  const date = amzDate(now);
  const dateStamp = date.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/${SERVICE}/aws4_request`;
  const signedHeaders = 'content-type;host';

  const query = [
    ['X-Amz-Algorithm', ALGORITHM],
    ['X-Amz-Content-Sha256', UNSIGNED_PAYLOAD],
    ['X-Amz-Credential', `${accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', date],
    ['X-Amz-Expires', String(expiresIn)],
    ['X-Amz-SignedHeaders', signedHeaders],
    // Matches the AWS SDK's presigner; ignored by S3/B2 but part of the signature.
    ['x-id', 'PutObject'],
  ]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, value]) => `${uriEncode(name)}=${uriEncode(value)}`)
    .join('&');

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    query,
    `content-type:${contentType}\nhost:${host}\n`,
    signedHeaders,
    UNSIGNED_PAYLOAD,
  ].join('\n');

  const stringToSign = [
    ALGORITHM,
    date,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = [dateStamp, region, SERVICE, 'aws4_request'].reduce(
    (key, value) => hmac(key, value),
    Buffer.from(`AWS4${secretAccessKey}`, 'utf8')
  );

  const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  return `${url.protocol}//${host}${canonicalUri}?${query}&X-Amz-Signature=${signature}`;
}

/**
 * Signs a single S3 request with an Authorization header.
 * Returns the URL, method and headers to pass to fetch.
 */
export function signAwsRequest({
  method,
  url,
  headers = {},
  payloadHash = sha256Hex(''),
  accessKeyId,
  secretAccessKey,
  region,
  service = SERVICE,
  now = new Date(),
}) {
  const target = new URL(url);
  const date = amzDate(now);
  const dateStamp = date.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const signed = {};
  for (const [name, value] of Object.entries(headers)) {
    const key = String(name).trim().toLowerCase();
    if (!key) continue;
    signed[key] = String(value).trim().replace(/\s+/g, ' ');
  }
  signed.host = target.host;
  signed['x-amz-date'] = date;
  signed['x-amz-content-sha256'] = payloadHash;

  const headerNames = Object.keys(signed).sort();
  const canonicalHeaders = headerNames.map((name) => `${name}:${signed[name]}\n`).join('');
  const signedHeaders = headerNames.join(';');

  const canonicalRequest = [
    method.toUpperCase(),
    target.pathname,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const stringToSign = [
    ALGORITHM,
    date,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = [dateStamp, region, service, 'aws4_request'].reduce(
    (key, value) => hmac(key, value),
    Buffer.from(`AWS4${secretAccessKey}`, 'utf8')
  );
  const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  const outHeaders = { ...signed };
  outHeaders.authorization =
    `${ALGORITHM} Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return { url: target.toString(), method: method.toUpperCase(), headers: outHeaders };
}

export function objectUrl(endpoint, bucket, key) {
  const base = endpoint.trim().replace(/\/+$/, '');
  return `${base}/${uriEncode(`${bucket}/${key}`, false)}`;
}
