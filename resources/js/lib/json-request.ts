/**
 * Laravel's validation error response (HTTP 422).
 */
export type ValidationErrorResponse = {
    message: string;
    errors: Record<string, string[]>;
};

/**
 * Keeps the first message for each field, keyed the way Laravel names them
 * (`first_name`, `address.city`, `addresses.0.line1`).
 */
export function firstValidationErrors(
    response: ValidationErrorResponse,
): Record<string, string> {
    return Object.fromEntries(
        Object.entries(response.errors).map(([key, messages]) => [
            key,
            messages[0],
        ]),
    );
}

/**
 * Reads the XSRF-TOKEN cookie Laravel sets on every web response. Sending it
 * back in the X-XSRF-TOKEN header satisfies CSRF protection on web.php routes.
 */
function readXsrfToken(): string | null {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Sends a JSON request to one of the app's own endpoints using the signed-in
 * session. The Accept header makes Laravel answer with JSON (401, 403, 422)
 * instead of redirecting.
 */
export function sendJsonRequest(
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    url: string,
    body: unknown,
): Promise<Response> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const xsrfToken = readXsrfToken();

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    return fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        body: JSON.stringify(body),
    });
}
