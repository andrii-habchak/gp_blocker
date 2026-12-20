export const DEFAULT_PATTERN = String.raw`^file:///.*/PaloAltoNetworks/GlobalProtect/_samlpost_\d+\.html(?:[?#].*)?$`;

export function safeDecode(url) {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}

export function validate(source) {
  try {
    new RegExp(source, 'i');
    return null;
  } catch (e) {
    return e.message;
  }
}

export function compile(sources) {
  const out = [];
  for (const source of sources) {
    if (validate(source) === null) out.push(new RegExp(source, 'i'));
  }
  return out;
}

export function matches(url, sources) {
  if (!url) return false;
  const decoded = safeDecode(url);
  return compile(sources).some((re) => re.test(decoded));
}

// Query strings and fragments can carry SAML requests or session tokens,
// so they are never stored.
export function redact(url) {
  return String(url).replace(/[?#].*$/, '');
}
