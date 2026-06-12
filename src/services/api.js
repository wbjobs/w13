import log from './log';

const defaultServerUrl =
  process.env.REACT_APP_SERVER_URL || 'http://0.0.0.0:9999/api';

const apiUrl = url => `${defaultServerUrl}${url}`;

const unexpectedErrorMsg =
  'Unexpected error contacting babelfish server. Please, try again.';

function returnUnexpectedError(err) {
  log.error(err);
  // eslint-disable-next-line
  throw [unexpectedErrorMsg];
}

// The Go backend returns the same JSON error format for all error statuses
// (400, 408, 500): { status: 2, errors: [{ message: "..." }] }
function extractErrors(resp) {
  return resp
    .json()
    .then(json => json.errors.map(e => e.message))
    .catch(returnUnexpectedError)
    .then(errors => {
      throw errors;
    });
}

function checkStatus(resp) {
  if (resp.status < 200 || resp.status >= 300) {
    return extractErrors(resp);
  }
  return resp;
}

function parseError(resp) {
  if (resp.ok) {
    return resp;
  }
  return extractErrors(resp);
}

export function parse(mode, language, filename, code, query, serverUrl) {
  return fetch(apiUrl('/parse'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      server_url: serverUrl,
      mode,
      language,
      filename,
      content: code,
      query,
    }),
  })
    .catch(returnUnexpectedError)
    .then(parseError)
    .then(resp => resp.json().catch(returnUnexpectedError));
}

function normalizeError(err) {
  if (Array.isArray(err)) {
    return err;
  }
  if (typeof err === 'object' && err.hasOwnProperty('message')) {
    return [err.message];
  } else if (typeof err === 'string') {
    return [err];
  }

  return [null];
}

export function getGist(gist) {
  return fetch(apiUrl('/gist?url=' + gist), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })
    .then(checkStatus)
    .then(resp => resp.text())
    .catch(err => {
      log.error(err);
      return Promise.reject(normalizeError(err));
    });
}

export function version(serverUrl) {
  return info(infoEndpoints.version, serverUrl);
}

export function listDrivers(serverUrl) {
  return info(infoEndpoints.drivers, serverUrl);
}

const infoEndpoints = {
  version: '/version',
  drivers: '/drivers',
};

export function info(endpoint, serverUrl) {
  return fetch(apiUrl(endpoint), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      server_url: serverUrl,
    }),
  })
    .then(checkStatus)
    .then(resp => resp.json())
    .catch(err => {
      log.error(err);
      return Promise.reject(normalizeError(err));
    });
}
