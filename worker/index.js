import { convertHtml } from './convert.js';

const ROUTE_PREFIX = '/zh-hant';
const HTML_CONTENT_TYPE = /(?:text\/html|application\/xhtml\+xml)/i;
const MAX_ASSET_REDIRECTS = 5;

function isTraditionalPath(pathname) {
  return pathname === ROUTE_PREFIX || pathname.startsWith(`${ROUTE_PREFIX}/`);
}

async function fetchAsset(env, request, targetUrl) {
  const assetRequest = new Request(targetUrl, {
    method: request.method,
    headers: request.headers,
    redirect: 'manual'
  });
  return env.ASSETS.fetch(assetRequest);
}

function redirectedPath(location, target) {
  try {
    const next = new URL(location, target);
    if (next.origin === target.origin) return next.pathname;
  } catch (error) {
    return null;
  }
  return null;
}

async function fetchSource(env, request, url, initialPath) {
  let sourcePath = initialPath;

  for (let attempt = 0; attempt < MAX_ASSET_REDIRECTS; attempt += 1) {
    const target = new URL(url.toString());
    target.pathname = sourcePath;
    const response = await fetchAsset(env, request, target);

    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      const nextPath = redirectedPath(location, target);
      if (nextPath) {
        sourcePath = nextPath;
        continue;
      }
      return { response, sourcePath };
    }

    if (
      response.status === 404 &&
      !sourcePath.endsWith('/') &&
      !/\.[a-z0-9]+$/i.test(sourcePath)
    ) {
      const htmlTarget = new URL(target.toString());
      htmlTarget.pathname = `${sourcePath}.html`;
      const fallback = await fetchAsset(env, request, htmlTarget);
      const fallbackLocation = fallback.headers.get('location');
      if (fallback.status >= 300 && fallback.status < 400 && fallbackLocation) {
        const nextPath = redirectedPath(fallbackLocation, htmlTarget);
        if (nextPath) {
          sourcePath = nextPath;
          continue;
        }
      }
      return { response: fallback, sourcePath };
    }

    return { response, sourcePath };
  }

  return {
    response: new Response('Too many redirects', { status: 508 }),
    sourcePath
  };
}

function headResponse(response) {
  return new Response(null, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!isTraditionalPath(url.pathname)) return env.ASSETS.fetch(request);

    if (url.pathname === ROUTE_PREFIX) {
      const redirectUrl = new URL(url.toString());
      redirectUrl.pathname = `${ROUTE_PREFIX}/`;
      return Response.redirect(redirectUrl.toString(), 308);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD' }
      });
    }

    const initialPath = url.pathname.slice(ROUTE_PREFIX.length) || '/';
    const { response: source, sourcePath } = await fetchSource(env, request, url, initialPath);
    const contentType = source.headers.get('content-type') || '';
    if (source.ok && sourcePath !== initialPath && HTML_CONTENT_TYPE.test(contentType)) {
      const redirectUrl = new URL(url);
      redirectUrl.pathname = `${ROUTE_PREFIX}${sourcePath}`;
      return Response.redirect(redirectUrl, 308);
    }

    if (request.method === 'HEAD') return headResponse(source);
    if (!HTML_CONTENT_TYPE.test(contentType)) return source;

    const html = await source.text();
    const converted = convertHtml(html, sourcePath, true, source.ok && sourcePath !== '/404');
    const headers = new Headers(source.headers);
    headers.delete('content-length');
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('content-language', 'zh-Hant');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');

    return new Response(converted, {
      status: source.status,
      statusText: source.statusText,
      headers
    });
  }
};
