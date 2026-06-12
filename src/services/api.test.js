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

  it('should return error when the request is not successful', () => {
    fetch.mockReject('some err');

    const promise = parse('python', '', '');
    return expect(promise).rejects.toEqual([
      'Unexpected error contacting babelfish server. Please, try again.',
    ]);
  });

  it('should extract error messages from 400 response body', () => {
    fetch.mockResponse(
      JSON.stringify({
        status: 2,
        errors: [{ message: 'error parsing UAST: syntax error at line 5' }],
      }),
      { status: 400, statusText: 'Bad Request' }
    );

    const promise = parse('python', 'test.py', 'invalid syntax');
    return expect(promise).rejects.toEqual([
      'error parsing UAST: syntax error at line 5',
    ]);
  });

  it('should extract error messages from 408 timeout response body', () => {
    fetch.mockResponse(
      JSON.stringify({
        status: 2,
        errors: [{ message: 'error parsing UAST: timeout' }],
      }),
      { status: 408, statusText: 'Request Timeout' }
    );

    const promise = parse('python', 'test.py', 'huge file');
    return expect(promise).rejects.toEqual(['error parsing UAST: timeout']);
  });

  it('should extract error messages from 500 response body', () => {
    fetch.mockResponse(
      JSON.stringify({
        status: 2,
        errors: [{ message: 'error starting client: connection refused' }],
      }),
      { status: 500, statusText: 'Internal Server Error' }
    );

    const promise = parse('python', 'test.py', 'x = 1');
    return expect(promise).rejects.toEqual([
      'error starting client: connection refused',
    ]);
  });

  it('should handle multiple error messages in response body', () => {
    fetch.mockResponse(
      JSON.stringify({
        status: 2,
        errors: [{ message: 'error 1' }, { message: 'error 2' }],
      }),
      { status: 500, statusText: 'Internal Server Error' }
    );

    const promise = parse('python', 'test.py', 'x = 1');
    return expect(promise).rejects.toEqual(['error 1', 'error 2']);
  });

  it('should return unexpected error when error response body is not valid JSON', () => {
    fetch.mockResponse('not json', {
      status: 500,
      statusText: 'Internal Server Error',
    });

    const promise = parse('python', 'test.py', 'x = 1');
    return expect(promise).rejects.toEqual([
      'Unexpected error contacting babelfish server. Please, try again.',
    ]);
  });

  it('should return unexpected error when error response JSON has wrong structure', () => {
    fetch.mockResponse(JSON.stringify({ unexpected: 'format' }), {
      status: 500,
      statusText: 'Internal Server Error',
    });

    const promise = parse('python', 'test.py', 'x = 1');
    return expect(promise).rejects.toEqual([
      'Unexpected error contacting babelfish server. Please, try again.',
    ]);
  });
});
