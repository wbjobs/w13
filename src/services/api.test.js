import { parse } from './api';

describe('api/parse', () => {
  it('should return the UAST and language when the request is successful', () => {
    fetch.mockResponse(JSON.stringify({ uast: 'ok', language: 'python' }));

    const promise = parse(
      'python',
      'test.py',
      'def sum(a, b):\n  return a + b\n'
    );
    return expect(promise).resolves.toEqual({ uast: 'ok', language: 'python' });
  });

  it('should return an unexpected error when the request fails at the network level', () => {
    fetch.mockReject('some err');

    return expect(parse('python', '', '')).rejects.toEqual([
      'Unexpected error contacting babelfish server. Please, try again.',
    ]);
  });

  // The server replies with the same JSON error body for every non-2xx status,
  // so the real message must reach the user regardless of the HTTP code.
  [400, 408, 500].forEach(status => {
    it(`should surface the server error messages on HTTP ${status}`, () => {
      fetch.mockResponse(
        JSON.stringify({
          status: 2,
          errors: [{ message: 'error parsing UAST: syntax error at line 5' }],
        }),
        { status }
      );

      return expect(parse('python', '', '')).rejects.toEqual([
        'error parsing UAST: syntax error at line 5',
      ]);
    });
  });
});
